import * as vscode from "vscode";
import { getUri } from "../utilities/getUri";
import { getNonce } from "../utilities/getNonce";
import { FileService } from "../services/fileService";

export class RecruitPanel {
  public static currentPanel: RecruitPanel | undefined;
  private readonly _panel: vscode.WebviewPanel;
  private readonly _disposables: vscode.Disposable[] = [];
  private _studyUri: vscode.Uri;
  private readonly _fileService: FileService;

  private constructor(panel: vscode.WebviewPanel, extensionUri: vscode.Uri, studyUri: vscode.Uri) {
    this._panel = panel;
    this._studyUri = studyUri;
    this._fileService = new FileService();
    this._panel.onDidDispose(() => this.dispose(), null, this._disposables);
    this._panel.webview.html = this._getWebviewContent(this._panel.webview, extensionUri);
    this._setWebviewMessageListener(this._panel.webview);
  }

  public static render(extensionUri: vscode.Uri, studyUri: vscode.Uri) {
    if (RecruitPanel.currentPanel) {
      RecruitPanel.currentPanel._studyUri = studyUri;
      RecruitPanel.currentPanel._panel.reveal(vscode.ViewColumn.One);
    } else {
      const panel = vscode.window.createWebviewPanel(
        "recruitPanel",
        "Recruit Participants",
        vscode.ViewColumn.One,
        {
          enableScripts: true,
          localResourceRoots: [vscode.Uri.joinPath(extensionUri, "out"), vscode.Uri.joinPath(extensionUri, "resources")],
        }
      );

      RecruitPanel.currentPanel = new RecruitPanel(panel, extensionUri, studyUri);
    }
  }

  public dispose() {
    RecruitPanel.currentPanel = undefined;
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
    const styleUri = getUri(webview, extensionUri, ['resources', 'styles.css']); // We'll create a basic CSS file

    return /*html*/ `
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}';">
          <title>Recruit Participants</title>
          <style>
            body { font-family: var(--vscode-font-family); padding: 20px; color: var(--vscode-editor-foreground); background-color: var(--vscode-editor-background); }
            h1 { font-size: 1.5em; margin-bottom: 20px; border-bottom: 1px solid var(--vscode-panel-border); padding-bottom: 10px; }
            .filter-bar { display: flex; gap: 10px; margin-bottom: 20px; background: var(--vscode-editor-inactiveSelectionBackground); padding: 10px; border-radius: 4px; }
            select, button { padding: 5px 10px; background: var(--vscode-button-background); color: var(--vscode-button-foreground); border: none; cursor: pointer; }
            select { background: var(--vscode-dropdown-background); color: var(--vscode-dropdown-foreground); border: 1px solid var(--vscode-dropdown-border); }
            .candidate-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 20px; }
            .candidate-card { border: 1px solid var(--vscode-panel-border); padding: 15px; border-radius: 6px; background: var(--vscode-editor-background); box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
            .candidate-header { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
            .avatar { width: 40px; height: 40px; background: #ccc; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; color: #333; }
            .candidate-info h3 { margin: 0; font-size: 1.1em; }
            .candidate-info p { margin: 0; font-size: 0.9em; opacity: 0.8; }
            .tags { display: flex; flex-wrap: wrap; gap: 5px; margin: 10px 0; }
            .tag { background: var(--vscode-textBadge-background); color: var(--vscode-textBadge-foreground); padding: 2px 6px; border-radius: 3px; font-size: 0.8em; }
            .match-score { color: #4caf50; font-weight: bold; font-size: 0.9em; margin-bottom: 10px; }
            .actions { display: flex; justify-content: flex-end; }
            button.invite-btn { background: var(--vscode-button-background); }
            button.invite-btn:hover { background: var(--vscode-button-hoverBackground); }
          </style>
        </head>
        <body>
          <h1>Recruit Participants (Mock)</h1>
          
          <div class="filter-bar">
            <select id="role-filter">
              <option value="all">All Roles</option>
              <option value="developer">Developer</option>
              <option value="pm">Product Manager</option>
              <option value="designer">Designer</option>
            </select>
            <select id="industry-filter">
              <option value="all">All Industries</option>
              <option value="tech">Technology</option>
              <option value="finance">Finance</option>
              <option value="healthcare">Healthcare</option>
            </select>
            <button id="refresh-btn">Find Candidates</button>
          </div>

          <div class="candidate-grid" id="candidate-grid">
            <!-- Candidates will be injected here -->
          </div>

          <script nonce="${nonce}">
            const vscode = acquireVsCodeApi();
            
            const candidates = [
              { name: "Alex Chen", role: "Senior Developer", industry: "FinTech", match: 95, tags: ["React", "Node.js", "High Frequency Trading"] },
              { name: "Sarah Jones", role: "Product Manager", industry: "Healthcare", match: 88, tags: ["B2B", "Compliance", "Agile"] },
              { name: "Mike Ross", role: "UX Designer", industry: "E-commerce", match: 82, tags: ["Figma", "User Research", "Mobile"] },
              { name: "Emily Blunt", role: "DevOps Engineer", industry: "Tech", match: 91, tags: ["AWS", "Kubernetes", "CI/CD"] },
              { name: "David Kim", role: "CTO", industry: "Startup", match: 75, tags: ["Strategy", "Scaling", "Fundraising"] },
            ];

            function renderCandidates() {
              const grid = document.getElementById('candidate-grid');
              grid.innerHTML = candidates.map(c => \`
                <div class="candidate-card">
                  <div class="candidate-header">
                    <div class="avatar">\${c.name.charAt(0)}</div>
                    <div class="candidate-info">
                      <h3>\${c.name}</h3>
                      <p>\${c.role}</p>
                    </div>
                  </div>
                  <div class="match-score">\${c.match}% Match</div>
                  <div class="tags">
                    \${c.tags.map(t => \`<span class="tag">\${t}</span>\`).join('')}
                  </div>
                  <div class="actions">
                    <button class="invite-btn" data-candidate="\${c.name}">Invite to Study</button>
                  </div>
                </div>
              \`).join('');
            }

            // Event delegation for invite buttons
            document.getElementById('candidate-grid').addEventListener('click', (e) => {
                if (e.target.classList.contains('invite-btn')) {
                    const name = e.target.getAttribute('data-candidate');
                    invite(name);
                }
            });

            window.invite = (name) => {
              const candidate = candidates.find(c => c.name === name);
              vscode.postMessage({
                command: 'invite',
                candidate: candidate
              });
            };

            document.getElementById('refresh-btn').addEventListener('click', () => {
              // Shuffle for effect
              candidates.sort(() => Math.random() - 0.5);
              renderCandidates();
            });

            // Initial render
            renderCandidates();
          </script>
        </body>
      </html>
    `;
  }

  private _setWebviewMessageListener(webview: vscode.Webview) {
    webview.onDidReceiveMessage(
      (message: any) => {
        const command = message.command;
        const text = message.text;

        switch (command) {
          case "invite":
            const candidate = message.candidate;
            const participantName = candidate.name;
            const filename = participantName.toLowerCase().replace(/\s+/g, '-') + '.md';
            
            const content = `
# Participant: ${participantName}

**Role**: ${candidate.role}
**Industry**: ${candidate.industry}
**Match Score**: ${candidate.match}%
**Tags**: ${candidate.tags.join(', ')}

**Status**: Invited
**Date**: ${new Date().toISOString()}

## Notes

- [ ] 
`;
            const metadata = {
                name: participantName,
                role: candidate.role,
                industry: candidate.industry,
                matchScore: candidate.match,
                tags: candidate.tags,
                status: 'invited',
                invitedAt: new Date().toISOString()
            };

            this._fileService.createStudyParticipantFile(this._studyUri, filename, content.trim(), metadata)
                .then(() => {
                    vscode.window.showInformationMessage(`Invitation sent to ${participantName}! Participant file created.`);
                    vscode.commands.executeCommand('cde.refreshExplorer');
                })
                .catch(err => {
                    vscode.window.showErrorMessage(`Failed to create participant file: ${err.message}`);
                });
            return;
        }
      },
      undefined,
      this._disposables
    );
  }
}
