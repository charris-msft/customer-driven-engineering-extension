import * as vscode from 'vscode';
import { FileService } from '../services/fileService';

export class CdeExplorerProvider implements vscode.TreeDataProvider<CdeItem> {
    private _onDidChangeTreeData: vscode.EventEmitter<CdeItem | undefined | void> = new vscode.EventEmitter<CdeItem | undefined | void>();
    readonly onDidChangeTreeData: vscode.Event<CdeItem | undefined | void> = this._onDidChangeTreeData.event;

    constructor(private fileService: FileService) {}

    refresh(): void {
        this._onDidChangeTreeData.fire();
    }

    getTreeItem(element: CdeItem): vscode.TreeItem {
        // Add icons and tooltips for root nodes and buttons
        if (element.contextValue === 'feedback-root') {
            element.iconPath = new vscode.ThemeIcon('comment-discussion');
            element.tooltip = 'Customer Feedback';
        } else if (element.contextValue === 'specs-root') {
            element.iconPath = new vscode.ThemeIcon('file-code');
            element.tooltip = 'Feature Specs';
        } else if (element.contextValue === 'personas-root') {
            element.iconPath = new vscode.ThemeIcon('account');
            element.tooltip = 'Personas';
        } else if (element.contextValue === 'studies-root') {
            element.iconPath = new vscode.ThemeIcon('beaker');
            element.tooltip = 'User Studies';
        } else if (element.contextValue === 'start-workflow') {
            element.iconPath = new vscode.ThemeIcon('rocket');
            element.command = {
                command: 'cde.startWorkflow',
                title: 'Start CDE Workflow',
            };
            element.tooltip = 'Start the CDE guided workflow';
        } else if (element.contextValue === 'new-feedback') {
            element.iconPath = new vscode.ThemeIcon('add');
            element.command = {
                command: 'cde.newFeedback',
                title: 'New Feedback',
            };
            element.tooltip = 'Create new feedback';
          } else if (element.contextValue === 'new-spec') {
            element.iconPath = new vscode.ThemeIcon('add');
            element.command = {
                command: 'cde.newSpec',
                title: 'New Spec',
            };
            element.tooltip = 'Create new spec';
        } else if (element.contextValue === 'new-persona') {
            element.iconPath = new vscode.ThemeIcon('add');
            element.command = {
                command: 'cde.newPersona',
                title: 'New Persona',
            };
            element.tooltip = 'Create new persona';
        } else if (element.contextValue === 'new-study') {
            element.iconPath = new vscode.ThemeIcon('add');
            element.command = {
                command: 'cde.newUserStudy',
                title: 'New User Study',
            };
            element.tooltip = 'Create new user study';
        } else if (element.contextValue === 'recruit-users') {
            element.iconPath = new vscode.ThemeIcon('organization');
            if (!element.command) {
                element.command = {
                    command: 'cde.recruitUsers',
                    title: 'Recruit Users',
                };
            }
            element.tooltip = 'Find participants for your study';
        } else if (element.contextValue === 'add-participant') {
            element.iconPath = new vscode.ThemeIcon('add');
            if (!element.command) {
                element.command = {
                    command: 'cde.addParticipant',
                    title: 'Add Participant',
                };
            }
            element.tooltip = 'Manually add a participant';
        }
        return element;
    }

    async getChildren(element?: CdeItem): Promise<CdeItem[]> {
        if (!element) {
            // Add Start Workflow button and root sections
            return Promise.resolve([
                new CdeItem('Start Workflow', vscode.TreeItemCollapsibleState.None, 'start-workflow'),
                new CdeItem('Feedback', vscode.TreeItemCollapsibleState.Collapsed, 'feedback-root'),
                new CdeItem('Specs', vscode.TreeItemCollapsibleState.Collapsed, 'specs-root'),
                new CdeItem('Personas', vscode.TreeItemCollapsibleState.Collapsed, 'personas-root'),
                new CdeItem('User Studies', vscode.TreeItemCollapsibleState.Collapsed, 'studies-root')
            ]);
        }

        const root = this.fileService.getWorkspaceRoot();
        if (!root) { return []; }

        if (element.contextValue === 'feedback-root') {
            const dir = this.fileService.getFeedbackDir();
            const uri = vscode.Uri.joinPath(root, dir);
            // Add a "New Feedback" button at the top
            const items = await this.getFiles(uri, 'feedback-item');
            return [new CdeItem('New Feedback', vscode.TreeItemCollapsibleState.None, 'new-feedback'), ...items];
        } else if (element.contextValue === 'specs-root') {
            const dir = this.fileService.getSpecsDir();
            const uri = vscode.Uri.joinPath(root, dir);
            // Specs are in subdirectories
            const items = await this.getSpecDirs(uri);
            return [new CdeItem('New Spec', vscode.TreeItemCollapsibleState.None, 'new-spec'), ...items];
        } else if (element.contextValue === 'personas-root') {
            // Assuming personas dir is 'personas'
            const uri = vscode.Uri.joinPath(root, 'personas');
            const items = await this.getFiles(uri, 'persona-item');
            return [new CdeItem('New Persona', vscode.TreeItemCollapsibleState.None, 'new-persona'), ...items];
        } else if (element.contextValue === 'studies-root') {
            const dir = this.fileService.getStudiesDir();
            const uri = vscode.Uri.joinPath(root, dir);
            // Use getStudyDirs to list study folders
            const items = await this.getStudyDirs(uri);
            
            // Make study items collapsible so we can add children
            items.forEach(item => item.collapsibleState = vscode.TreeItemCollapsibleState.Collapsed);

            return [
                new CdeItem('New User Study', vscode.TreeItemCollapsibleState.None, 'new-study'),
                ...items
            ];
        } else if (element.contextValue === 'study-item') {
            const recruitItem = new CdeItem('Recruit Participants', vscode.TreeItemCollapsibleState.None, 'recruit-users');
            // Pass the study uri as an argument to the command
            recruitItem.command = {
                command: 'cde.recruitUsers',
                title: 'Recruit Users',
                arguments: [element.resourceUri]
            };

            const addParticipantItem = new CdeItem('Add Participant', vscode.TreeItemCollapsibleState.None, 'add-participant');
            addParticipantItem.command = {
                command: 'cde.addParticipant',
                title: 'Add Participant',
                arguments: [element.resourceUri]
            };

            // List participants (other .md files in the study folder)
            const studyFileUri = element.resourceUri!;
            const studyDirUri = vscode.Uri.joinPath(studyFileUri, '..');
            const participantItems = await this.getParticipantFiles(studyDirUri);

            return [recruitItem, addParticipantItem, ...participantItems];
        }

        return [];
    }

    private async getFiles(uri: vscode.Uri, contextValue: string): Promise<CdeItem[]> {
        try {
            const entries = await vscode.workspace.fs.readDirectory(uri);
            return entries
                .filter(([name, type]) => type === vscode.FileType.File && name.endsWith('.md'))
                .map(([name]) => {
                    const item = new CdeItem(name, vscode.TreeItemCollapsibleState.None, contextValue);
                    item.resourceUri = vscode.Uri.joinPath(uri, name);
                    item.command = {
                        command: 'vscode.open',
                        title: 'Open File',
                        arguments: [item.resourceUri]
                    };
                    return item;
                });
        } catch (e) {
            return [];
        }
    }

    private async getParticipantFiles(uri: vscode.Uri): Promise<CdeItem[]> {
        try {
            const entries = await vscode.workspace.fs.readDirectory(uri);
            return entries
                .filter(([name, type]) => type === vscode.FileType.File && name.endsWith('.md') && name !== 'study.md')
                .map(([name]) => {
                    const item = new CdeItem(name, vscode.TreeItemCollapsibleState.None, 'participant-item');
                    item.resourceUri = vscode.Uri.joinPath(uri, name);
                    item.command = {
                        command: 'vscode.open',
                        title: 'Open Participant',
                        arguments: [item.resourceUri]
                    };
                    item.iconPath = new vscode.ThemeIcon('person');
                    return item;
                });
        } catch (e) {
            return [];
        }
    }

    private async getStudyDirs(uri: vscode.Uri): Promise<CdeItem[]> {
        try {
            const entries = await vscode.workspace.fs.readDirectory(uri);
            return entries
                .filter(([name, type]) => type === vscode.FileType.Directory)
                .map(([name]) => {
                    const item = new CdeItem(name, vscode.TreeItemCollapsibleState.None, 'study-item');
                    // Point to the study.md inside the folder
                    const studyUri = vscode.Uri.joinPath(uri, name, 'study.md');
                    item.resourceUri = studyUri;
                    item.command = {
                        command: 'vscode.open',
                        title: 'Open Study',
                        arguments: [studyUri]
                    };
                    return item;
                });
        } catch (e) {
            return [];
        }
    }

    private async getSpecDirs(uri: vscode.Uri): Promise<CdeItem[]> {
        try {
            const entries = await vscode.workspace.fs.readDirectory(uri);
            return entries
                .filter(([name, type]) => type === vscode.FileType.Directory)
                .map(([name]) => {
                    const item = new CdeItem(name, vscode.TreeItemCollapsibleState.None, 'spec-item');
                    // For specs, we probably want to open the spec.md inside
                    const specUri = vscode.Uri.joinPath(uri, name, 'spec.md');
                    item.command = {
                        command: 'vscode.open',
                        title: 'Open Spec',
                        arguments: [specUri]
                    };
                    return item;
                });
        } catch (e) {
            return [];
        }
    }
}

class CdeItem extends vscode.TreeItem {
    constructor(
        public readonly label: string,
        public collapsibleState: vscode.TreeItemCollapsibleState,
        public readonly contextValue: string
    ) {
        super(label, collapsibleState);
    }
}
