import * as vscode from 'vscode';
import { FileService } from '../services/fileService';

export async function newPersonaCommand() {
    const name = await vscode.window.showInputBox({
        prompt: 'Enter Persona Name',
        placeHolder: 'Sarah the SysAdmin'
    });

    if (!name) { return; }

    const role = await vscode.window.showInputBox({
        prompt: 'Enter Role',
        placeHolder: 'System Administrator'
    });

    if (!role) { return; }

    const description = await vscode.window.showInputBox({
        prompt: 'Enter Description/Bio',
        placeHolder: 'Sarah manages a fleet of 500 servers...',
        ignoreFocusOut: true
    });

    if (!description) { return; }

    const fileService = new FileService();
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const filename = `${slug}.md`;

    const metadata = {
        name: name,
        role: role,
        created: new Date().toISOString()
    };

    try {
        const uri = await fileService.createPersonaFile(filename, description, metadata);
        const doc = await vscode.workspace.openTextDocument(uri);
        await vscode.window.showTextDocument(doc);
    } catch (error: any) {
        vscode.window.showErrorMessage(`Failed to create persona: ${error.message}`);
    }
}
