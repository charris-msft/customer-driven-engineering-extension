import * as vscode from 'vscode';
import { FileService } from '../services/fileService';
import * as crypto from 'crypto';

export async function pasteFeedbackCommand() {
    const content = await vscode.env.clipboard.readText();
    if (!content) {
        vscode.window.showErrorMessage('Clipboard is empty');
        return;
    }

    const customer = await vscode.window.showInputBox({
        prompt: 'Enter Customer Name',
        placeHolder: 'Acme Corp'
    });

    if (!customer) { return; }

    const source = await vscode.window.showInputBox({
        prompt: 'Enter Source',
        placeHolder: 'Email, Call, Intercom',
        value: 'Clipboard'
    });

    if (!source) { return; }

    const fileService = new FileService();
    const date = new Date();
    const dateStr = date.toISOString().split('T')[0];
    const slug = customer.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const timestamp = date.getTime(); 
    const filename = `${dateStr}-${slug}-${timestamp}.md`;

    const metadata = {
        id: crypto.randomUUID(),
        date: date.toISOString(),
        customer: customer,
        source: source,
        tags: []
    };

    try {
        const uri = await fileService.createFeedbackFile(filename, content, metadata);
        const doc = await vscode.workspace.openTextDocument(uri);
        await vscode.window.showTextDocument(doc);
    } catch (error: any) {
        vscode.window.showErrorMessage(`Failed to create feedback: ${error.message}`);
    }
}
