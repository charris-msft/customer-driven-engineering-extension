import * as vscode from 'vscode';
import { FileService } from '../services/fileService';
import { getSpecTemplate } from '../templates/specTemplate';
import * as crypto from 'crypto';

export async function newSpecCommand() {
    const featureName = await vscode.window.showInputBox({
        prompt: 'Enter Feature Name',
        placeHolder: 'Dark Mode'
    });

    if (!featureName) { return; }

    const description = await vscode.window.showInputBox({
        prompt: 'Enter Feature Description',
        placeHolder: 'Allow users to switch to dark theme',
        ignoreFocusOut: true
    });

    if (!description) { return; }

    const fileService = new FileService();
    
    // Determine next spec number
    const root = fileService.getWorkspaceRoot();
    if (!root) { return; }
    const specsDir = fileService.getSpecsDir();
    const specsUri = vscode.Uri.joinPath(root, specsDir);
    
    let nextNum = 1;
    try {
        const entries = await vscode.workspace.fs.readDirectory(specsUri);
        const dirs = entries.filter(([name, type]) => type === vscode.FileType.Directory);
        const numbers = dirs.map(([name]) => parseInt(name.split('-')[0])).filter(n => !isNaN(n));
        if (numbers.length > 0) {
            nextNum = Math.max(...numbers) + 1;
        }
    } catch (e) {
        // Directory might not exist, start at 1
    }

    const numStr = nextNum.toString().padStart(3, '0');
    const slug = featureName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const featureDirName = `${numStr}-${slug}`;
    
    const content = getSpecTemplate(featureName, description);
    
    const metadata = {
        id: crypto.randomUUID(),
        title: featureName,
        status: 'Draft',
        created: new Date().toISOString(),
        priority: 'P1' // Default
    };

    try {
        const uri = await fileService.createSpecFile(featureDirName, 'spec.md', content, metadata);
        const doc = await vscode.workspace.openTextDocument(uri);
        await vscode.window.showTextDocument(doc);
    } catch (error: any) {
        vscode.window.showErrorMessage(`Failed to create spec: ${error.message}`);
    }
}
