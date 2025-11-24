import * as vscode from 'vscode';
import { FileService } from '../services/fileService';
import { FeedbackItem } from '../models/feedback';
import * as crypto from 'crypto';

export async function newFeedbackCommand() {
    const customer = await vscode.window.showInputBox({
        prompt: 'Enter Customer Name',
        placeHolder: 'Acme Corp'
    });

    if (!customer) { return; }

    const source = await vscode.window.showInputBox({
        prompt: 'Enter Source',
        placeHolder: 'Email, Call, Intercom',
        value: 'Email'
    });

    if (!source) { return; }

    const content = await vscode.window.showInputBox({
        prompt: 'Enter Feedback Content',
        placeHolder: 'Customer requested dark mode...',
        ignoreFocusOut: true
    });

    if (!content) { return; }

    const fileService = new FileService();
    const date = new Date();
    const dateStr = date.toISOString().split('T')[0];
    const slug = customer.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const filename = `${dateStr}-${slug}.md`;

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
