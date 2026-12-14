import type {
  CompletedReportResponse,
  PendingReportResponse,
  RequestLog,
  Task,
  TaskListResponse,
  TaskPayload,
  TaskSummaryReport,
  ValidationErrorItem,
} from '../types';

export class ApiRequestError extends Error {
  status: number;
  errors: ValidationErrorItem[];

  constructor(message: string, status: number, errors: ValidationErrorItem[] = []) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.errors = errors;
  }
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const text = await res.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new ApiRequestError('Sunucudan geçersiz JSON yanıtı alındı.', res.status);
    }
  }

  if (!res.ok) {
    const obj = parsed as { message?: string; errors?: ValidationErrorItem[] } | null;
    throw new ApiRequestError(
      obj?.message ?? `İstek başarısız oldu (HTTP ${res.status}).`,
      res.status,
      Array.isArray(obj?.errors) ? obj.errors : []
    );
  }

  return parsed as T;
}

export interface TaskQueryParams {
  keyword?: string;
  status?: string;
  priority?: string;
  project?: string;
  assignee?: string;
  sort?: string;
  order?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export async function fetchTasks(params: TaskQueryParams = {}): Promise<TaskListResponse> {
  const search = new URLSearchParams();
  const trimmedKeyword = params.keyword?.trim() ?? '';

  if (trimmedKeyword) search.set('keyword', trimmedKeyword);
  if (params.status) search.set('status', params.status);
  if (params.priority) search.set('priority', params.priority);
  if (params.project) search.set('project', params.project);
  if (params.assignee) search.set('assignee', params.assignee);
  if (params.sort) search.set('sort', params.sort);
  if (params.order) search.set('order', params.order);
  if (params.page) search.set('page', String(params.page));
  if (params.limit) search.set('limit', String(params.limit));

  const basePath = trimmedKeyword ? '/tasks/search' : '/tasks';
  const query = search.toString();
  const res = await fetch(query ? `${basePath}?${query}` : basePath);
  return parseJsonResponse<TaskListResponse>(res);
}

export async function fetchTaskById(id: string): Promise<Task> {
  const res = await fetch(`/tasks/${encodeURIComponent(id)}`);
  const payload = await parseJsonResponse<{ success: boolean; data: Task }>(res);
  return payload.data;
}

export async function createTaskRequest(body: TaskPayload): Promise<Task> {
  const res = await fetch('/tasks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const payload = await parseJsonResponse<{ success: boolean; data: Task }>(res);
  return payload.data;
}

export async function updateTaskRequest(id: string, body: TaskPayload): Promise<Task> {
  const res = await fetch(`/tasks/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const payload = await parseJsonResponse<{ success: boolean; data: Task }>(res);
  return payload.data;
}

export async function patchTaskRequest(id: string, body: Partial<TaskPayload>): Promise<Task> {
  const res = await fetch(`/tasks/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const payload = await parseJsonResponse<{ success: boolean; data: Task }>(res);
  return payload.data;
}

export async function deleteTaskRequest(id: string): Promise<Task> {
  const res = await fetch(`/tasks/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  const payload = await parseJsonResponse<{ success: boolean; data: Task }>(res);
  return payload.data;
}

export async function fetchSummaryReport(): Promise<TaskSummaryReport> {
  const res = await fetch('/reports/summary');
  const payload = await parseJsonResponse<{ success: boolean; data: TaskSummaryReport }>(res);
  return payload.data;
}

export async function fetchCompletedReport(): Promise<CompletedReportResponse> {
  const res = await fetch('/reports/completed');
  return parseJsonResponse<CompletedReportResponse>(res);
}

export async function fetchPendingReport(): Promise<PendingReportResponse> {
  const res = await fetch('/reports/pending');
  return parseJsonResponse<PendingReportResponse>(res);
}

export async function fetchLogs(method?: string): Promise<{ total: number; data: RequestLog[] }> {
  const query = method ? `?method=${encodeURIComponent(method)}` : '';
  const res = await fetch(`/api/logs${query}`);
  return parseJsonResponse<{ success: boolean; total: number; data: RequestLog[] }>(res);
}

export async function clearLogsRequest(): Promise<void> {
  const res = await fetch('/api/logs', { method: 'DELETE' });
  await parseJsonResponse<{ success: boolean }>(res);
}

export async function fetchDocMarkdown(slug: 'readme' | 'proje-tanitim'): Promise<string> {
  const res = await fetch(`/api/docs/${slug}`);
  if (!res.ok) {
    throw new ApiRequestError('Doküman yüklenemedi.', res.status);
  }
  return res.text();
}
