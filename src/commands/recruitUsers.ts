import * as vscode from 'vscode';
import { RecruitPanel } from '../panels/RecruitPanel';

export function recruitUsersCommand(context: vscode.ExtensionContext, studyUri?: vscode.Uri) {
    if (studyUri) {
        RecruitPanel.render(context.extensionUri, studyUri);
    } else {
        vscode.window.showErrorMessage("Please select a User Study to recruit for.");
    }
}
