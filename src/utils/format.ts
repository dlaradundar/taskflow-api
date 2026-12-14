import type { HttpMethod, TaskPriority, TaskStatus } from '../types';

export const STATUS_LABELS: Record<TaskStatus, string> = {
  pending: 'Beklemede',
  in_progress: 'Devam Ediyor',
  completed: 'Tamamlandı',
};

export const STATUS_TEXT_CLASS: Record<TaskStatus, string> = {
  pending: 'text-amber-700 dark:text-amber-400',
  in_progress: 'text-blue-700 dark:text-blue-400',
  completed: 'text-green-700 dark:text-green-400',
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: 'Düşük',
  medium: 'Orta',
  high: 'Yüksek',
};

export const PRIORITY_TEXT_CLASS: Record<TaskPriority, string> = {
  low: 'text-muted',
  medium: 'text-amber-700 dark:text-amber-400',
  high: 'text-red-700 dark:text-red-400',
};

export const METHOD_TEXT_CLASS: Record<HttpMethod | string, string> = {
  GET: 'text-blue-700 dark:text-blue-400',
  POST: 'text-green-700 dark:text-green-400',
  PUT: 'text-amber-700 dark:text-amber-400',
  PATCH: 'text-orange-700 dark:text-orange-400',
  DELETE: 'text-red-700 dark:text-red-400',
};

export function statusCodeTextClass(code: number): string {
  if (code >= 200 && code < 300) return 'text-emerald-700 dark:text-emerald-400';
  if (code >= 300 && code < 400) return 'text-sky-700 dark:text-sky-400';
  if (code >= 400 && code < 500) return 'text-amber-700 dark:text-amber-400';
  return 'text-red-700 dark:text-red-400';
}

export function formatShortDate(value: string | null): string {
  if (!value) return '—';
  const parsed = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat('tr-TR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

export function formatDateTime(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(parsed);
}

export function isTaskOverdue(dueDate: string | null, status: TaskStatus): boolean {
  if (!dueDate || status === 'completed') return false;
  const today = new Date().toISOString().slice(0, 10);
  return dueDate < today;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toLocaleUpperCase('tr-TR');
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toLocaleUpperCase('tr-TR');
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}
