import * as vscode from 'vscode';
import { FileService } from '../services/fileService';
import { AIService } from '../services/aiService';
import * as crypto from 'crypto';

export async function draftSpecCommand(uris?: vscode.Uri[]) {
    let selectedUris = uris;

    if (!selectedUris || selectedUris.length === 0) {
        // If no URIs passed (e.g. command palette), prompt user to select feedback files
        const fileService = new FileService();
        const feedbackDir = fileService.getFeedbackDir();
        const root = fileService.getWorkspaceRoot();
        if (!root) { return; }
        
        const feedbackUri = vscode.Uri.joinPath(root, feedbackDir);
        const files = await vscode.workspace.findFiles(new vscode.RelativePattern(feedbackUri, '*.md'));
        
        if (files.length === 0) {
            vscode.window.showInformationMessage('No feedback files found to draft from.');
            return;
        }

        const selected = await vscode.window.showQuickPick(files.map(f => f.fsPath), {
            canPickMany: true,
            placeHolder: 'Select feedback files to analyze'
        });

        if (!selected) { return; }
        selectedUris = selected.map(p => vscode.Uri.file(p));
    }

    if (!selectedUris || selectedUris.length === 0) { return; }

    const featureName = await vscode.window.showInputBox({
        prompt: 'Enter Feature Name for Draft',
        placeHolder: 'AI Generated Feature'
    });
    
    if (!featureName) { return; }

    // Read content
    const fileService = new FileService();
    const feedbackContents: string[] = [];
    
    await vscode.window.withProgress({
        location: vscode.ProgressLocation.Notification,
        title: "Drafting Spec from Feedback...",
        cancellable: false
    }, async (progress) => {
        for (const uri of selectedUris!) {
            const { content } = await fileService.readFile(uri);
            feedbackContents.push(content);
        }

        const aiService = new AIService();
        try {
            const draftContent = await aiService.draftSpec(feedbackContents);
            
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
            } catch (e) {}

            const numStr = nextNum.toString().padStart(3, '0');
            const slug = featureName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
            const featureDirName = `${numStr}-${slug}`;

            const header = `# Feature Specification: ${featureName}

**Feature Branch**: \`[###-feature-name]\`
**Created**: ${new Date().toISOString().split('T')[0]}
**Status**: Draft
**Input**: AI Draft from ${selectedUris!.length} feedback files

`;
            const fullContent = header + draftContent;

            const metadata = {
                id: crypto.randomUUID(),
                title: featureName,
                status: 'Draft',
                created: new Date().toISOString(),
                priority: 'P2'
            };

            const uri = await fileService.createSpecFile(featureDirName, 'spec.md', fullContent, metadata);
            const doc = await vscode.workspace.openTextDocument(uri);
            await vscode.window.showTextDocument(doc);

        } catch (error: any) {
            vscode.window.showErrorMessage(`Failed to draft spec: ${error.message}`);
        }
    });
}
