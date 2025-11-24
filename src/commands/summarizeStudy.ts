import * as vscode from 'vscode';
import { AIService } from '../services/aiService';
import { FileService } from '../services/fileService';

export async function summarizeStudyCommand() {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        vscode.window.showErrorMessage('Please open a User Study file to summarize.');
        return;
    }

    const document = editor.document;
    
    // Check if it's a user study file (simple check: in studies dir or has metadata)
    // For now, just check if it has "Raw Notes" section
    const text = document.getText();
    if (!text.includes('## Raw Notes')) {
        vscode.window.showErrorMessage('This file does not appear to be a User Study (missing "Raw Notes" section).');
        return;
    }

    // Extract Raw Notes
    const rawNotesRegex = /## Raw Notes\s+([\s\S]*?)(?=\n##|$)/;
    const match = text.match(rawNotesRegex);
    
    if (!match || !match[1].trim()) {
        vscode.window.showErrorMessage('No raw notes found to summarize.');
        return;
    }

    const rawNotes = match[1].trim();

    await vscode.window.withProgress({
        location: vscode.ProgressLocation.Notification,
        title: "Summarizing User Study...",
        cancellable: false
    }, async (progress) => {
        try {
            const aiService = new AIService();
            const summary = await aiService.summarizeStudy(rawNotes);

            // Append or replace Summary section
            const summaryRegex = /## Summary\s+([\s\S]*?)(?=\n##|$)/;
            let newText = text;
            
            if (summaryRegex.test(text)) {
                newText = text.replace(summaryRegex, `## Summary\n\n${summary}\n`);
            } else {
                newText = text + `\n\n## Summary\n\n${summary}\n`;
            }

            const fullRange = new vscode.Range(
                document.positionAt(0),
                document.positionAt(text.length)
            );

            await editor.edit(editBuilder => {
                editBuilder.replace(fullRange, newText);
            });
            
            vscode.window.showInformationMessage('User Study summarized successfully!');
        } catch (error: any) {
            vscode.window.showErrorMessage(`Failed to summarize study: ${error.message}`);
        }
    });
}
