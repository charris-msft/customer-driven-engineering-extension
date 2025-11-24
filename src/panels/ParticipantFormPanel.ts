import * as vscode from "vscode";
import { getUri } from "../utilities/getUri";
import { getNonce } from "../utilities/getNonce";
import { FileService } from "../services/fileService";

export class ParticipantFormPanel {
  public static currentPanel: ParticipantFormPanel | undefined;
  private readonly _panel: vscode.WebviewPanel;
  private readonly _disposables: vscode.Disposable[] = [];
  private readonly _studyUri: vscode.Uri;

  private constructor(panel: vscode.WebviewPanel, extensionUri: vscode.Uri, studyUri: vscode.Uri) {
    this._panel = panel;
    this._studyUri = studyUri;
    this._panel.onDidDispose(() => this.dispose(), null, this._disposables);
    this._panel.webview.html = this._getWebviewContent(this._panel.webview, extensionUri);
    this._setWebviewMessageListener(this._panel.webview);
  }

  public static render(extensionUri: vscode.Uri, studyUri: vscode.Uri) {
    if (ParticipantFormPanel.currentPanel) {
      ParticipantFormPanel.currentPanel._panel.reveal(vscode.ViewColumn.One);
    } else {
      const panel = vscode.window.createWebviewPanel(
        "participantFormPanel",
        "Add Participant",
        vscode.ViewColumn.One,
        {
          enableScripts: true,
          localResourceRoots: [vscode.Uri.joinPath(extensionUri, "out"), vscode.Uri.joinPath(extensionUri, "resources")],
        }
      );

      ParticipantFormPanel.currentPanel = new ParticipantFormPanel(panel, extensionUri, studyUri);
    }
  }

  public dispose() {
    ParticipantFormPanel.currentPanel = undefined;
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
          <title>Add Participant</title>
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
          <h1>Add Participant</h1>
          <form id="participant-form">
            <div class="form-group">
              <label for="name">Name</label>
              <input type="text" id="name" name="name" placeholder="e.g. John Doe" required>
            </div>
            
            <div class="form-group">
              <label for="role">Role</label>
              <input type="text" id="role" name="role" placeholder="e.g. Senior Developer" required>
            </div>

            <div class="form-group">
              <label for="industry">Industry</label>
              <input type="text" id="industry" name="industry" placeholder="e.g. FinTech">
            </div>

            <div class="form-group">
              <label for="tags">Tags (comma separated)</label>
              <input type="text" id="tags" name="tags" placeholder="e.g. React, Node.js">
            </div>

            <button type="submit">Add Participant</button>
          </form>

          <script nonce="${nonce}">
            const vscode = acquireVsCodeApi();
            
            document.getElementById('participant-form').addEventListener('submit', (e) => {
              e.preventDefault();
              const name = document.getElementById('name').value;
              const role = document.getElementById('role').value;
              const industry = document.getElementById('industry').value;
              const tags = document.getElementById('tags').value;

              vscode.postMessage({
                command: 'createParticipant',
                data: { name, role, industry, tags }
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
          case "createParticipant":
            await this._createParticipant(data);
            this.dispose();
            return;
        }
      },
      undefined,
      this._disposables
    );
  }

  private async _createParticipant(data: any) {
    const fileService = new FileService();
    const filename = data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.md';
    const tagsArray = data.tags.split(',').map((t: string) => t.trim()).filter((t: string) => t.length > 0);

    const metadata = {
        name: data.name,
        role: data.role,
        industry: data.industry,
        tags: tagsArray,
        status: 'Manual Entry',
        addedAt: new Date().toISOString()
    };

    const content = `
# Participant: ${data.name}

**Role**: ${data.role}
**Industry**: ${data.industry}
**Tags**: ${tagsArray.join(', ')}

**Status**: Manual Entry
**Date**: ${new Date().toISOString()}

## Notes

- [ ] 
`;

    try {
        await fileService.createStudyParticipantFile(this._studyUri, filename, content.trim(), metadata);
        
        // Refresh the explorer view
        await vscode.commands.executeCommand('cde.refreshExplorer');
        vscode.window.showInformationMessage(`Participant ${data.name} added successfully.`);
    } catch (error: any) {
        vscode.window.showErrorMessage(`Failed to add participant: ${error.message}`);
    }
  }
}
