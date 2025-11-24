export interface FeedbackItem {
    id: string;
    date: string;
    customer: string;
    source: string;
    content: string;
    tags?: string[];
}
