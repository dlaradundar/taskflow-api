export type TaskStatus = 'pending' | 'in_progress' | 'completed';
export type TaskPriority = 'low' | 'medium' | 'high';

export const TASK_STATUSES: readonly TaskStatus[] = ['pending', 'in_progress', 'completed'] as const;
export const TASK_PRIORITIES: readonly TaskPriority[] = ['low', 'medium', 'high'] as const;

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignee: string;
  project: string;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RequestLog {
  id: string;
  method: string;
  endpoint: string;
  statusCode: number;
  durationMs: number;
  timestamp: string;
}

export interface ValidationErrorItem {
  field: string;
  message: string;
}
