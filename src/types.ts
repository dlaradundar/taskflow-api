export type TaskStatus = 'pending' | 'in_progress' | 'completed';
export type TaskPriority = 'low' | 'medium' | 'high';
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export type ActiveSection = 'tasks' | 'reports' | 'tester' | 'logs' | 'docs';
export type ThemeMode = 'dark' | 'light';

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

export interface TaskPayload {
  title: string;
  description: string;
  status?: TaskStatus;
  priority: TaskPriority;
  assignee: string;
  project?: string;
  dueDate?: string | null;
}

export interface ValidationErrorItem {
  field: string;
  message: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface TaskListResponse {
  success: boolean;
  count: number;
  total: number;
  pagination: PaginationMeta;
  facets?: {
    assignees: string[];
    projects: string[];
  };
  data: Task[];
}

export interface CompletedReportResponse {
  success: boolean;
  count: number;
  totalTasks: number;
  completionRate: number;
  data: Task[];
}

export interface PendingReportResponse {
  success: boolean;
  count: number;
  waitingCount: number;
  inProgressCount: number;
  data: Task[];
}

export interface SummaryAssigneeRow {
  assignee: string;
  total: number;
  completed: number;
  inProgress: number;
  pending: number;
}

export interface SummaryProjectRow {
  project: string;
  total: number;
  completed: number;
  open: number;
}

export interface TaskSummaryReport {
  total: number;
  completed: number;
  inProgress: number;
  pending: number;
  overdue: number;
  completionRate: number;
  byStatus: {
    pending: number;
    in_progress: number;
    completed: number;
  };
  byPriority: {
    high: number;
    medium: number;
    low: number;
  };
  byAssignee: SummaryAssigneeRow[];
  byProject: SummaryProjectRow[];
  recentTasks: Task[];
}

export interface RequestLog {
  id: string;
  method: string;
  endpoint: string;
  statusCode: number;
  durationMs: number;
  timestamp: string;
}

export interface ApiPreset {
  id: string;
  group: 'crud' | 'advanced' | 'validation' | 'reports';
  label: string;
  scope: 'Zorunlu' | 'İsteğe Bağlı';
  method: HttpMethod;
  path: string;
  description: string;
  body?: string;
}

export interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'error' | 'info';
}
