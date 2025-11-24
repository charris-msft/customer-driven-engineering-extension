import * as vscode from 'vscode';
import { ParticipantFormPanel } from '../panels/ParticipantFormPanel';

export function addParticipant(context: vscode.ExtensionContext, studyUri: vscode.Uri) {
    ParticipantFormPanel.render(context.extensionUri, studyUri);
}
