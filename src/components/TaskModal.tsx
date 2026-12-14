import { X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ApiRequestError, createTaskRequest, updateTaskRequest } from '../api/client';
import type { Task, TaskPriority, TaskStatus } from '../types';

interface TaskModalProps {
  open: boolean;
  editingTask: Task | null;
  knownProjects: string[];
  knownAssignees: string[];
  onClose: () => void;
  onSaved: (task: Task, mode: 'create' | 'edit') => void;
}

export function TaskModal({
  open,
  editingTask,
  knownProjects,
  knownAssignees,
  onClose,
  onSaved,
}: TaskModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [status, setStatus] = useState<TaskStatus>('pending');
  const [assignee, setAssignee] = useState('');
  const [project, setProject] = useState('TaskFlow API');
  const [dueDate, setDueDate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    if (editingTask) {
      setTitle(editingTask.title);
      setDescription(editingTask.description);
      setPriority(editingTask.priority);
      setStatus(editingTask.status);
      setAssignee(editingTask.assignee);
      setProject(editingTask.project);
      setDueDate(editingTask.dueDate ?? '');
    } else {
      setTitle('');
      setDescription('');
      setPriority('medium');
      setStatus('pending');
      setAssignee('');
      setProject('TaskFlow API');
      setDueDate('');
    }
    setFormError(null);
    setFieldErrors({});
  }, [open, editingTask]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, submitting, onClose]);

  if (!open) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setFormError(null);
    setFieldErrors({});

    try {
      const payload = {
        title,
        description,
        priority,
        status,
        assignee,
        project: project.trim() || 'Genel',
        dueDate: dueDate.trim() || null,
      };

      const saved = editingTask
        ? await updateTaskRequest(editingTask.id, payload)
        : await createTaskRequest(payload);

      onSaved(saved, editingTask ? 'edit' : 'create');
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setFormError(err.message);
        const mapped: Record<string, string> = {};
        for (const item of err.errors) {
          if (!mapped[item.field]) {
            mapped[item.field] = item.message;
          }
        }
        setFieldErrors(mapped);
      } else {
        setFormError('Görev kaydedilirken bağlantı hatası oluştu.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/65"
        onClick={() => {
          if (!submitting) onClose();
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-lg border border-line bg-surface">
        <div className="flex shrink-0 items-center justify-between border-b border-line px-5 py-3.5 sm:px-6 sm:py-4">
          <div className="min-w-0 pr-3">
            <h2 id="task-modal-title" className="truncate text-base font-semibold text-ink sm:text-lg">
              {editingTask ? `Görevi düzenle · ${editingTask.id}` : 'Yeni görev oluştur'}
            </h2>
            <p className="mt-0.5 font-mono text-xs text-muted">
              {editingTask ? `PUT /tasks/${editingTask.id}` : 'POST /tasks'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Kapat"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted hover:bg-subtle hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
          {formError && (
            <div
              role="alert"
              className="rounded-md border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300"
            >
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="task-title" className="block text-sm font-medium text-ink">
              Başlık <span className="text-faint font-mono text-xs">(title)</span>
            </label>
            <input
              id="task-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Örn. Kullanıcı filtreleme testlerini tamamla"
              className="mt-1.5 h-10 w-full rounded-md border border-line bg-canvas px-3 text-sm text-ink placeholder:text-faint focus:border-brand focus:outline-none"
            />
            {fieldErrors.title && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.title}</p>
            )}
          </div>

          <div>
            <label htmlFor="task-description" className="block text-sm font-medium text-ink">
              Açıklama <span className="text-faint font-mono text-xs">(description)</span>
            </label>
            <textarea
              id="task-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Görevin kapsamı ve beklenen sonucu..."
              className="mt-1.5 w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-faint focus:border-brand focus:outline-none"
            />
            {fieldErrors.description && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.description}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="task-assignee" className="block text-sm font-medium text-ink">
                Atanan kişi <span className="text-faint font-mono text-xs">(assignee)</span>
              </label>
              <input
                id="task-assignee"
                type="text"
                list="taskflow-assignees"
                value={assignee}
                onChange={(e) => setAssignee(e.target.value)}
                placeholder="Örn. Musa"
                className="mt-1.5 h-10 w-full rounded-md border border-line bg-canvas px-3 text-sm text-ink placeholder:text-faint focus:border-brand focus:outline-none"
              />
              <datalist id="taskflow-assignees">
                {knownAssignees.map((person) => (
                  <option key={person} value={person} />
                ))}
              </datalist>
              {fieldErrors.assignee && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.assignee}</p>
              )}
            </div>

            <div>
              <label htmlFor="task-project" className="block text-sm font-medium text-ink">
                Proje <span className="text-faint font-mono text-xs">(project)</span>
              </label>
              <input
                id="task-project"
                type="text"
                list="taskflow-projects"
                value={project}
                onChange={(e) => setProject(e.target.value)}
                placeholder="Örn. TaskFlow API"
                className="mt-1.5 h-10 w-full rounded-md border border-line bg-canvas px-3 text-sm text-ink placeholder:text-faint focus:border-brand focus:outline-none"
              />
              <datalist id="taskflow-projects">
                {knownProjects.map((proj) => (
                  <option key={proj} value={proj} />
                ))}
              </datalist>
              {fieldErrors.project && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.project}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="task-priority" className="block text-sm font-medium text-ink">
                Öncelik
              </label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="mt-1.5 h-10 w-full rounded-md border border-line bg-canvas px-3 text-sm text-ink focus:border-brand focus:outline-none"
              >
                <option value="low">Düşük</option>
                <option value="medium">Orta</option>
                <option value="high">Yüksek</option>
              </select>
              {fieldErrors.priority && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.priority}</p>
              )}
            </div>

            <div>
              <label htmlFor="task-status" className="block text-sm font-medium text-ink">
                Durum
              </label>
              <select
                id="task-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="mt-1.5 h-10 w-full rounded-md border border-line bg-canvas px-3 text-sm text-ink focus:border-brand focus:outline-none"
              >
                <option value="pending">Beklemede</option>
                <option value="in_progress">Devam Ediyor</option>
                <option value="completed">Tamamlandı</option>
              </select>
              {fieldErrors.status && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.status}</p>
              )}
            </div>

            <div>
              <label htmlFor="task-due" className="block text-sm font-medium text-ink">
                Teslim tarihi
              </label>
              <input
                id="task-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-md border border-line bg-canvas px-3 text-sm font-mono tabular-nums text-ink focus:border-brand focus:outline-none"
              />
              {fieldErrors.dueDate && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.dueDate}</p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-line pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="h-10 rounded-md border border-line bg-canvas px-4 text-sm font-medium text-ink hover:bg-subtle whitespace-nowrap"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-10 rounded-md bg-brand px-5 text-sm font-medium text-brand-ink hover:bg-brand-hover disabled:opacity-60 whitespace-nowrap"
            >
              {submitting ? 'Kaydediliyor...' : editingTask ? 'Güncelle' : 'Kaydet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
