import { ArrowUpRight, Pencil, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { deleteTaskRequest, fetchTaskById, patchTaskRequest } from '../api/client';
import type { Task, TaskPriority, TaskStatus } from '../types';
import {
  PRIORITY_TEXT_CLASS,
  STATUS_TEXT_CLASS,
  formatDateTime,
  formatShortDate,
  isTaskOverdue,
} from '../utils/format';

interface TaskDetailDrawerProps {
  taskId: string | null;
  onClose: () => void;
  onEdit: (task: Task) => void;
  onUpdated: (task: Task) => void;
  onDeleted: (task: Task) => void;
  onOpenInTester: (method: 'GET', path: string) => void;
}

export function TaskDetailDrawer({
  taskId,
  onClose,
  onEdit,
  onUpdated,
  onDeleted,
  onOpenInTester,
}: TaskDetailDrawerProps) {
  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savingField, setSavingField] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!taskId) {
      setTask(null);
      setConfirmDelete(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setConfirmDelete(false);

    fetchTaskById(taskId)
      .then((data) => {
        if (!cancelled) setTask(data);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [taskId]);

  useEffect(() => {
    if (!taskId) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [taskId, onClose]);

  if (!taskId) return null;

  async function handlePatch(patch: Partial<{ status: TaskStatus; priority: TaskPriority }>) {
    if (!task) return;
    setSavingField(true);
    try {
      const updated = await patchTaskRequest(task.id, patch);
      setTask(updated);
      onUpdated(updated);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSavingField(false);
    }
  }

  async function handleDelete() {
    if (!task) return;
    setSavingField(true);
    try {
      const removed = await deleteTaskRequest(task.id);
      onDeleted(removed);
    } catch (err) {
      setError((err as Error).message);
      setSavingField(false);
    }
  }

  const overdue = task ? isTaskOverdue(task.dueDate, task.status) : false;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Görev detayı"
    >
      <div className="fixed inset-0 bg-black/55" onClick={onClose} aria-hidden="true" />

      <div className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-line bg-surface">
        <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-line px-4 sm:h-16 sm:px-6">
          <span className="min-w-0 truncate font-mono text-xs font-medium text-muted">
            GET /tasks/{taskId}
          </span>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => onOpenInTester('GET', `/tasks/${taskId}`)}
              className="inline-flex h-9 items-center gap-1 rounded-md px-2 text-xs font-medium text-muted hover:bg-subtle hover:text-ink whitespace-nowrap sm:px-2.5"
            >
              <span>Testte Aç</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Detayı kapat"
              className="flex h-9 w-9 items-center justify-center rounded-md text-muted hover:bg-subtle hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          {loading && (
            <div className="space-y-4">
              <div className="h-4 w-24 animate-pulse rounded bg-subtle" />
              <div className="h-7 w-4/5 animate-pulse rounded bg-subtle" />
              <div className="h-20 w-full animate-pulse rounded bg-subtle" />
              <div className="h-32 w-full animate-pulse rounded bg-subtle" />
            </div>
          )}

          {!loading && error && (
            <div className="rounded-md border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          {!loading && task && (
            <div className="space-y-6">
              <div>
                <p className="font-mono text-xs text-muted">
                  {task.id} · {task.project}
                </p>
                <h2 className="mt-1.5 text-xl font-semibold leading-snug text-ink">
                  {task.title}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-muted">{task.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-4 border-y border-line py-5">
                <div>
                  <label htmlFor="drawer-status" className="block text-xs text-faint">
                    Durum
                  </label>
                  <select
                    id="drawer-status"
                    value={task.status}
                    disabled={savingField}
                    onChange={(e) => handlePatch({ status: e.target.value as TaskStatus })}
                    className={`mt-1.5 h-9 w-full rounded-md border border-line bg-canvas px-2.5 text-sm font-medium focus:border-brand focus:outline-none ${STATUS_TEXT_CLASS[task.status]}`}
                  >
                    <option value="pending" className="text-ink">Beklemede</option>
                    <option value="in_progress" className="text-ink">Devam Ediyor</option>
                    <option value="completed" className="text-ink">Tamamlandı</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="drawer-priority" className="block text-xs text-faint">
                    Öncelik
                  </label>
                  <select
                    id="drawer-priority"
                    value={task.priority}
                    disabled={savingField}
                    onChange={(e) => handlePatch({ priority: e.target.value as TaskPriority })}
                    className={`mt-1.5 h-9 w-full rounded-md border border-line bg-canvas px-2.5 text-sm font-medium focus:border-brand focus:outline-none ${PRIORITY_TEXT_CLASS[task.priority]}`}
                  >
                    <option value="low" className="text-ink">Düşük</option>
                    <option value="medium" className="text-ink">Orta</option>
                    <option value="high" className="text-ink">Yüksek</option>
                  </select>
                </div>
              </div>

              <dl className="divide-y divide-line text-sm">
                <div className="flex items-center justify-between py-3">
                  <dt className="text-muted">Atanan kişi</dt>
                  <dd className="font-medium text-ink">{task.assignee}</dd>
                </div>
                <div className="flex items-center justify-between py-3">
                  <dt className="text-muted">Proje</dt>
                  <dd className="font-medium text-ink">{task.project}</dd>
                </div>
                <div className="flex items-center justify-between py-3">
                  <dt className="text-muted">Teslim tarihi</dt>
                  <dd
                    className={`font-mono text-xs tabular-nums ${
                      overdue ? 'text-red-600 dark:text-red-400 font-medium' : 'text-ink'
                    }`}
                  >
                    {formatShortDate(task.dueDate)}
                    {overdue ? ' · Gecikmiş' : ''}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-3">
                  <dt className="text-muted">Oluşturulma</dt>
                  <dd className="font-mono text-xs tabular-nums text-muted">
                    {formatDateTime(task.createdAt)}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-3">
                  <dt className="text-muted">Son güncelleme</dt>
                  <dd className="font-mono text-xs tabular-nums text-muted">
                    {formatDateTime(task.updatedAt)}
                  </dd>
                </div>
              </dl>

              <div>
                <p className="text-xs font-medium text-muted">JSON yanıtı</p>
                <pre className="mt-2 overflow-x-auto rounded-md border border-line bg-canvas p-3.5 font-mono text-xs leading-relaxed text-ink">
                  {JSON.stringify(task, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </div>

        {task && (
          <div className="border-t border-line px-6 py-4">
            {confirmDelete ? (
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-ink">Bu görev kalıcı olarak silinsin mi?</span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    disabled={savingField}
                    className="h-9 rounded-md border border-line px-3 text-xs font-medium text-ink hover:bg-subtle whitespace-nowrap"
                  >
                    Vazgeç
                  </button>
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={savingField}
                    className="h-9 rounded-md bg-red-600 px-3 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-60 whitespace-nowrap"
                  >
                    Evet, sil
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex h-10 items-center gap-2 rounded-md border border-line px-3.5 text-sm font-medium text-red-600 hover:bg-red-500/10 dark:text-red-400 whitespace-nowrap"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Sil</span>
                </button>
                <button
                  type="button"
                  onClick={() => onEdit(task)}
                  className="inline-flex h-10 items-center gap-2 rounded-md border border-line bg-canvas px-4 text-sm font-medium text-ink hover:bg-subtle whitespace-nowrap"
                >
                  <Pencil className="h-4 w-4" />
                  <span>Düzenle</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
