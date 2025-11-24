import * as vscode from 'vscode';

export async function askAgentCommand(item: any) {
    let uri: vscode.Uri | undefined;

    if (item instanceof vscode.Uri) {
        uri = item;
    } else if (item && item.resourceUri) {
        uri = item.resourceUri;
    }

    if (!uri) {
        vscode.window.showErrorMessage('No file selected.');
        return;
    }

    // Open the file to ensure it's in the editor context
    await vscode.commands.executeCommand('vscode.open', uri);

    // Get relative path for the query
    const relativePath = vscode.workspace.asRelativePath(uri);

    // Open chat with @cde and the file reference
    // Using #file: syntax which is common for referencing files in Copilot Chat
    await vscode.commands.executeCommand('workbench.action.chat.open', { 
        query: `@cde #file:${relativePath} ` 
    });
}
