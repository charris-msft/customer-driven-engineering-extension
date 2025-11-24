import * as vscode from 'vscode';
import { StudyFormPanel } from '../panels/StudyFormPanel';

export async function newUserStudyCommand(context: vscode.ExtensionContext) {
    StudyFormPanel.render(context.extensionUri);
}
