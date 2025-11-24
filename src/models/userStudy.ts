export interface UserStudy {
    id: string;
    date: string;
    participant: string;
    topic: string;
    status: 'Scheduled' | 'Completed' | 'Cancelled';
    tags?: string[];
}
