import * as vscode from 'vscode';

export async function startWorkflowCommand() {
    const options: vscode.QuickPickItem[] = [
        {
            label: '$(comment-discussion) 1. Capture Feedback',
            description: 'Log raw customer insights',
            detail: 'Always start here. Gather evidence before building.'
        },
        {
            label: '$(sparkle) 2. Analyze & Draft',
            description: 'Use AI to draft a spec from feedback',
            detail: 'Select feedback files and let Copilot write the first draft.'
        },
        {
            label: '$(file-text) 3. Create Specification',
            description: 'Manually create a CDE Spec',
            detail: 'Define User Scenarios and Success Criteria.'
        },
        {
            label: '$(beaker) 4. Conduct User Study',
            description: 'Schedule and recruit for a study',
            detail: 'Validate your assumptions with real users.'
        },
        {
            label: '$(list-tree) 5. Manage Artifacts',
            description: 'Open the CDE Explorer',
            detail: 'View all your feedback and specs.'
        }
    ];

    const selection = await vscode.window.showQuickPick(options, {
        placeHolder: 'Where are you in the Customer Driven Engineering flow?',
        ignoreFocusOut: true
    });

    if (!selection) { return; }

    if (selection.label.includes('1. Capture Feedback')) {
        vscode.commands.executeCommand('cde.newFeedback');
    } else if (selection.label.includes('2. Analyze & Draft')) {
        vscode.commands.executeCommand('cde.draftSpec');
    } else if (selection.label.includes('3. Create Specification')) {
        vscode.commands.executeCommand('cde.newSpec');
    } else if (selection.label.includes('4. Conduct User Study')) {
        vscode.commands.executeCommand('cde.newUserStudy');
    } else if (selection.label.includes('5. Manage Artifacts')) {
        vscode.commands.executeCommand('workbench.view.extension.cde-explorer');
    }
}
