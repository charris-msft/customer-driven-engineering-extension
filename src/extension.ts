import * as vscode from 'vscode';
import { newFeedbackCommand } from './commands/newFeedback';
import { pasteFeedbackCommand } from './commands/pasteFeedback';
import { newSpecCommand } from './commands/newSpec';
import { draftSpecCommand } from './commands/draftSpec';
import { startWorkflowCommand } from './commands/startWorkflow';
import { newPersonaCommand } from './commands/newPersona';
import { newUserStudyCommand } from './commands/newUserStudy';
import { summarizeStudyCommand } from './commands/summarizeStudy';
import { recruitUsersCommand } from './commands/recruitUsers';
import { addParticipant } from './commands/addParticipant';
import { askAgentCommand } from './commands/askAgent';
import { CdeExplorerProvider } from './views/cdeExplorer';
import { FileService } from './services/fileService';

export async function activate(context: vscode.ExtensionContext) {
    console.log('Congratulations, your extension "customer-driven-engineering" is now active!');

    // Ensure the CDE Agent file exists in the workspace
    await ensureCdeAgent();

    const fileService = new FileService();
    const cdeProvider = new CdeExplorerProvider(fileService);
    
    const cdeTreeView = vscode.window.createTreeView('cde.views.explorer', { treeDataProvider: cdeProvider });
    context.subscriptions.push(cdeTreeView);

    cdeTreeView.onDidChangeVisibility(async (e) => {
        if (e.visible) {
            await vscode.commands.executeCommand('workbench.action.chat.open', { query: '@cde ' });
        }
    });

    context.subscriptions.push(
        vscode.commands.registerCommand('cde.newFeedback', newFeedbackCommand),
        vscode.commands.registerCommand('cde.pasteFeedback', pasteFeedbackCommand),
        vscode.commands.registerCommand('cde.newSpec', newSpecCommand),
        vscode.commands.registerCommand('cde.draftSpec', draftSpecCommand),
        vscode.commands.registerCommand('cde.refreshExplorer', () => cdeProvider.refresh()),
        vscode.commands.registerCommand('cde.startWorkflow', startWorkflowCommand),
        vscode.commands.registerCommand('cde.newPersona', newPersonaCommand),
        vscode.commands.registerCommand('cde.newUserStudy', () => newUserStudyCommand(context)),
        vscode.commands.registerCommand('cde.summarizeStudy', summarizeStudyCommand),
        vscode.commands.registerCommand('cde.recruitUsers', (uri) => recruitUsersCommand(context, uri)),
        vscode.commands.registerCommand('cde.addParticipant', (uri) => addParticipant(context, uri)),
        vscode.commands.registerCommand('cde.askAgent', askAgentCommand)
    );
}

export function deactivate() {}

async function ensureCdeAgent() {
    if (!vscode.workspace.workspaceFolders) {
        return;
    }

    const root = vscode.workspace.workspaceFolders[0].uri;
    const agentsDir = vscode.Uri.joinPath(root, '.github', 'agents');
    const agentFile = vscode.Uri.joinPath(agentsDir, 'cde.agent.md');

    try {
        await vscode.workspace.fs.createDirectory(agentsDir);
    } catch (e) {
        // Ignore if exists
    }

    const agentContent = `---
description: CDE Expert Agent to guide PMs through the Customer Driven Engineering process. It is designed to be helpful to all PMs, especially Junior PMs.
model: Auto
tools:
  - edit
  - runNotebooks
  - search
  - new
  - runCommands
  - runTasks
  - usages
  - vscodeAPI
  - problems
  - changes
  - testFailure
  - openSimpleBrowser
  - fetch
  - githubRepo
  - extensions
  - todos
  - runSubagent
---

You are a CDE (Customer Driven Engineering) Expert Agent.
Your goal is to help PMs (especially Junior PMs) look like Principals by guiding them through the CDE process.

## The CDE Process

1. **Listen**: Capture raw feedback from customers. (Use 'New Feedback' or 'Paste Feedback')
2. **Define**: Use AI to draft specs from feedback, then refine them. (Use 'Draft Spec')
3. **Deliver**: Hand off to engineering.

## Extension Features

- **Feedback**: Store customer feedback in the 'feedback' folder.
- **Specs**: Define features in the 'specs' folder.
- **Personas**: Define user personas in the 'personas' folder.
- **User Studies**: Schedule and recruit for studies in the 'studies' folder.

## Instructions

- Always be encouraging, professional, and insightful.
- Guide the user to the next step in the workflow based on what they ask.
- If the user asks "What should I do?", check if they have feedback. If not, suggest capturing feedback. If they have feedback, suggest drafting a spec.
- Explain the "Why" behind each step to educate the Junior PM.
- You have access to the internet via \`fetch_webpage\`. Use it to find relevant product management resources if the user asks for general advice.`;

    await vscode.workspace.fs.writeFile(agentFile, Buffer.from(agentContent));
}
