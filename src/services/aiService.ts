import * as vscode from 'vscode';

export class AIService {
    async draftSpec(feedbackContents: string[]): Promise<string> {
        // Relaxing the constraint to find any available Copilot model
        const models = await vscode.lm.selectChatModels({ vendor: 'copilot' });
        
        if (models.length === 0) {
            throw new Error('No Copilot models available. Please ensure GitHub Copilot Chat is installed and active.');
        }
        
        const model = models[0];
        
        const prompt = `
You are an expert Product Manager. Your task is to draft a feature specification based on the following customer feedback.
The specification must follow the "Customer Driven Engineering" format.

Here is the feedback:
${feedbackContents.join('\n---\n')}

Please generate the "User Scenarios & Testing" and "Requirements" sections of the spec.
Do not include the header or frontmatter, just the content for those sections.
Focus on the user problems identified in the feedback.
`;

        const messages = [
            vscode.LanguageModelChatMessage.User(prompt)
        ];

        const cancellationToken = new vscode.CancellationTokenSource().token;
        
        try {
            const response = await model.sendRequest(messages, {}, cancellationToken);
            
            let text = '';
            for await (const fragment of response.text) {
                text += fragment;
            }
            return text;
        } catch (err) {
            throw new Error(`AI request failed: ${err}`);
        }
    }

    async summarizeStudy(rawNotes: string): Promise<string> {
        const models = await vscode.lm.selectChatModels({ vendor: 'copilot' });
        
        if (models.length === 0) {
            throw new Error('No Copilot models available. Please ensure GitHub Copilot Chat is installed and active.');
        }
        
        const model = models[0];
        
        const prompt = `
You are an expert User Researcher. Your task is to summarize the following raw notes from a user study session.
Identify key insights, user pain points, and feature requests.

Here are the raw notes:
${rawNotes}

Please generate a concise summary in Markdown format.
`;

        const messages = [
            vscode.LanguageModelChatMessage.User(prompt)
        ];

        const cancellationToken = new vscode.CancellationTokenSource().token;
        
        try {
            const response = await model.sendRequest(messages, {}, cancellationToken);
            
            let text = '';
            for await (const fragment of response.text) {
                text += fragment;
            }
            return text;
        } catch (err) {
            throw new Error(`AI request failed: ${err}`);
        }
    }
}
