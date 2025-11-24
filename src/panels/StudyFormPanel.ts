import * as vscode from "vscode";
import { getUri } from "../utilities/getUri";
import { getNonce } from "../utilities/getNonce";
import { FileService } from "../services/fileService";
import * as crypto from 'crypto';

export class StudyFormPanel {
  public static currentPanel: StudyFormPanel | undefined;
  private readonly _panel: vscode.WebviewPanel;
  private readonly _disposables: vscode.Disposable[] = [];

  private constructor(panel: vscode.WebviewPanel, extensionUri: vscode.Uri) {
    this._panel = panel;
    this._panel.onDidDispose(() => this.dispose(), null, this._disposables);
    this._panel.webview.html = this._getWebviewContent(this._panel.webview, extensionUri);
    this._setWebviewMessageListener(this._panel.webview);
  }

  public static render(extensionUri: vscode.Uri) {
    if (StudyFormPanel.currentPanel) {
      StudyFormPanel.currentPanel._panel.reveal(vscode.ViewColumn.One);
    } else {
      const panel = vscode.window.createWebviewPanel(
        "studyFormPanel",
        "New User Study",
        vscode.ViewColumn.One,
        {
          enableScripts: true,
          localResourceRoots: [vscode.Uri.joinPath(extensionUri, "out"), vscode.Uri.joinPath(extensionUri, "resources")],
        }
      );

      StudyFormPanel.currentPanel = new StudyFormPanel(panel, extensionUri);
    }
  }

  public dispose() {
    StudyFormPanel.currentPanel = undefined;
    this._panel.dispose();
    while (this._disposables.length) {
      const disposable = this._disposables.pop();
      if (disposable) {
        disposable.dispose();
      }
    }
  }

  private _getWebviewContent(webview: vscode.Webview, extensionUri: vscode.Uri) {
    const nonce = getNonce();

    return /*html*/ `
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}';">
          <title>New User Study</title>
          <style>
            body { font-family: var(--vscode-font-family); padding: 20px; color: var(--vscode-editor-foreground); background-color: var(--vscode-editor-background); max-width: 600px; margin: 0 auto; }
            h1 { border-bottom: 1px solid var(--vscode-panel-border); padding-bottom: 10px; }
            .form-group { margin-bottom: 15px; }
            label { display: block; margin-bottom: 5px; font-weight: bold; }
            input, select, textarea { width: 100%; padding: 8px; background: var(--vscode-input-background); color: var(--vscode-input-foreground); border: 1px solid var(--vscode-input-border); border-radius: 2px; }
            input:focus, select:focus, textarea:focus { outline: 1px solid var(--vscode-focusBorder); }
            button { padding: 10px 20px; background: var(--vscode-button-background); color: var(--vscode-button-foreground); border: none; cursor: pointer; font-size: 1em; margin-top: 10px; }
            button:hover { background: var(--vscode-button-hoverBackground); }
          </style>
        </head>
        <body>
          <h1>Create New User Study</h1>
          <form id="study-form">
            <div class="form-group">
              <label for="topic">Study Topic</label>
              <input type="text" id="topic" name="topic" placeholder="e.g. Dashboard Usability Test" required>
            </div>

            <div class="form-group">
              <label for="date">Date</label>
              <input type="date" id="date" name="date" required>
            </div>

            <button type="submit">Create Study</button>
          </form>

          <script nonce="${nonce}">
            const vscode = acquireVsCodeApi();
            
            // Set default date to today
            document.getElementById('date').valueAsDate = new Date();

            document.getElementById('study-form').addEventListener('submit', (e) => {
              e.preventDefault();
              const topic = document.getElementById('topic').value;
              const date = document.getElementById('date').value;

              vscode.postMessage({
                command: 'createStudy',
                data: { topic, date }
              });
            });
          </script>
        </body>
      </html>
    `;
  }

  private _setWebviewMessageListener(webview: vscode.Webview) {
    webview.onDidReceiveMessage(
      async (message: any) => {
        const command = message.command;
        const data = message.data;

        switch (command) {
          case "createStudy":
            await this._createStudy(data);
            this.dispose();
            return;
        }
      },
      undefined,
      this._disposables
    );
  }

  private async _createStudy(data: any) {
    const fileService = new FileService();
    const slug = data.topic.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const filename = `${slug}.md`;

    const metadata = {
        id: crypto.randomUUID(),
        date: data.date,
        topic: data.topic,
        status: 'Scheduled',
        tags: []
    };

    const content = `
# User Study: ${data.topic}

**Date**: ${data.date}

## Raw Notes

- [ ] 

## Summary

(To be generated)
`;

    try {
        const uri = await fileService.createUserStudyFile(filename, content.trim(), metadata);
        
        // Refresh the explorer view
        await vscode.commands.executeCommand('cde.refreshExplorer');

        const doc = await vscode.workspace.openTextDocument(uri);
        await vscode.window.showTextDocument(doc);
        vscode.window.showInformationMessage(`User Study created: ${data.topic}`);
    } catch (error: any) {
        vscode.window.showErrorMessage(`Failed to create user study: ${error.message}`);
    }
  }
}
