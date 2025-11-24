import * as vscode from 'vscode';
import matter = require('gray-matter');

export class FileService {
    
    public getWorkspaceRoot(): vscode.Uri | undefined {
        return vscode.workspace.workspaceFolders?.[0]?.uri;
    }

    public getFeedbackDir(): string {
        return vscode.workspace.getConfiguration('cde').get('feedbackDir', 'feedback');
    }

    public getSpecsDir(): string {
        return vscode.workspace.getConfiguration('cde').get('specsDir', 'specs');
    }

    public getStudiesDir(): string {
        return vscode.workspace.getConfiguration('cde').get('studiesDir', 'studies');
    }

    async createFeedbackFile(filename: string, content: string, metadata: any): Promise<vscode.Uri> {
        const root = this.getWorkspaceRoot();
        if (!root) {
            throw new Error('No workspace open');
        }

        const feedbackDir = this.getFeedbackDir();
        const dirUri = vscode.Uri.joinPath(root, feedbackDir);
        
        await vscode.workspace.fs.createDirectory(dirUri);

        const fileUri = vscode.Uri.joinPath(dirUri, filename);
        const fileContent = matter.stringify(content, metadata);
        
        await vscode.workspace.fs.writeFile(fileUri, Buffer.from(fileContent));
        return fileUri;
    }

    async createSpecFile(featureDirName: string, filename: string, content: string, metadata: any): Promise<vscode.Uri> {
        const root = this.getWorkspaceRoot();
        if (!root) {
            throw new Error('No workspace open');
        }

        const specsDir = this.getSpecsDir();
        const dirUri = vscode.Uri.joinPath(root, specsDir, featureDirName);
        
        await vscode.workspace.fs.createDirectory(dirUri);

        const fileUri = vscode.Uri.joinPath(dirUri, filename);
        const fileContent = matter.stringify(content, metadata);
        
        await vscode.workspace.fs.writeFile(fileUri, Buffer.from(fileContent));
        return fileUri;
    }

    async createPersonaFile(filename: string, content: string, metadata: any): Promise<vscode.Uri> {
        const root = this.getWorkspaceRoot();
        if (!root) {
            throw new Error('No workspace open');
        }

        const dirUri = vscode.Uri.joinPath(root, 'personas');
        
        await vscode.workspace.fs.createDirectory(dirUri);

        const fileUri = vscode.Uri.joinPath(dirUri, filename);
        const fileContent = matter.stringify(content, metadata);
        
        await vscode.workspace.fs.writeFile(fileUri, Buffer.from(fileContent));
        return fileUri;
    }

    async createUserStudyFile(filename: string, content: string, metadata: any): Promise<vscode.Uri> {
        const root = this.getWorkspaceRoot();
        if (!root) {
            throw new Error('No workspace open');
        }

        const studiesDir = this.getStudiesDir();
        // Create a folder for the study
        const studySlug = filename.replace('.md', '');
        const dirUri = vscode.Uri.joinPath(root, studiesDir, studySlug);
        
        await vscode.workspace.fs.createDirectory(dirUri);

        // Create the study description file inside the folder
        const fileUri = vscode.Uri.joinPath(dirUri, 'study.md');
        const fileContent = matter.stringify(content, metadata);
        
        await vscode.workspace.fs.writeFile(fileUri, Buffer.from(fileContent));
        return fileUri;
    }

    async createStudyParticipantFile(studyUri: vscode.Uri, filename: string, content: string, metadata: any): Promise<vscode.Uri> {
        // studyUri points to the study.md file inside the study folder
        // We want to create the participant file in the same folder
        const parentDir = vscode.Uri.joinPath(studyUri, '..');
        
        // Ensure the directory exists (it should)
        await vscode.workspace.fs.createDirectory(parentDir);

        const fileUri = vscode.Uri.joinPath(parentDir, filename);
        const fileContent = matter.stringify(content, metadata);
        
        await vscode.workspace.fs.writeFile(fileUri, Buffer.from(fileContent));
        return fileUri;
    }
    
    async readFile(uri: vscode.Uri): Promise<{ content: string, data: any }> {
        const fileData = await vscode.workspace.fs.readFile(uri);
        const fileString = Buffer.from(fileData).toString('utf8');
        const parsed = matter(fileString);
        return { content: parsed.content, data: parsed.data };
    }
}
