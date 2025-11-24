export enum SpecStatus {
    Draft = 'Draft',
    Planned = 'Planned',
    InProgress = 'In-Progress',
    Done = 'Done'
}

export interface Spec {
    id: string;
    title: string;
    status: SpecStatus;
    created: string;
    priority: string;
    path: string; // Path to the spec file
}
