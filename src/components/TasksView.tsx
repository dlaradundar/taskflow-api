import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Search,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { fetchTasks, patchTaskRequest } from '../api/client';
import type {
  HttpMethod,
  PaginationMeta,
  Task,
  TaskStatus,
  TaskSummaryReport,
} from '../types';
import {
  PRIORITY_LABELS,
  PRIORITY_TEXT_CLASS,
  STATUS_LABELS,
  STATUS_TEXT_CLASS,
  formatShortDate,
  getInitials,
  isTaskOverdue,
} from '../utils/format';

interface TasksViewProps {
  refreshKey: number;
  summary: TaskSummaryReport | null;
  initialAssigneeFilter: string | null;
  onConsumeInitialAssignee: () => void;
  onFacetsLoaded: (projects: string[], assignees: string[]) => void;
  onSelectTask: (id: string) => void;
  onEditTask: (task: Task) => void;
  onCreateTask: () => void;
  onTaskMutated: (message: string) => void;
  onError: (message: string) => void;
  onOpenInTester: (method: HttpMethod, path: string) => void;
}

const STATUS_TABS: Array<{ value: '' | TaskStatus; label: string }> = [
  { value: '', label: 'Tümü' },
  { value: 'pending', label: 'Beklemede' },
  { value: 'in_progress', label: 'Devam Ediyor' },
  { value: 'completed', label: 'Tamamlandı' },
];

const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'En yeni' },
  { value: 'createdAt:asc', label: 'En eski' },
  { value: 'priority:desc', label: 'Öncelik (Yüksek)' },
  { value: 'dueDate:asc', label: 'Teslim tarihi' },
  { value: 'title:asc', label: 'Başlık (A–Z)' },
] as const;

export function TasksView({
  refreshKey,
  summary,
  initialAssigneeFilter,
  onConsumeInitialAssignee,
  onFacetsLoaded,
  onSelectTask,
  onEditTask,
  onCreateTask,
  onTaskMutated,
  onError,
  onOpenInTester,
}: TasksViewProps) {
  const [viewMode, setViewMode] = useState<'table' | 'board'>('table');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'' | TaskStatus>('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [sortOption, setSortOption] = useState<string>('createdAt:desc');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(8);

  const [tasks, setTasks] = useState<Task[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 8,
    total: 0,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
  });
  const [projects, setProjects] = useState<string[]>([]);
  const [assignees, setAssignees] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    if (initialAssigneeFilter) {
      setAssigneeFilter(initialAssigneeFilter);
      setPage(1);
      onConsumeInitialAssignee();
    }
  }, [initialAssigneeFilter, onConsumeInitialAssignee]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 240);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const [sortField, sortOrder] = sortOption.split(':') as [string, 'asc' | 'desc'];
  const effectiveLimit = viewMode === 'board' ? 100 : limit;
  const effectivePage = viewMode === 'board' ? 1 : page;

  const activeEndpointUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (debouncedSearch) params.set('keyword', debouncedSearch);
    if (statusFilter) params.set('status', statusFilter);
    if (priorityFilter) params.set('priority', priorityFilter);
    if (projectFilter) params.set('project', projectFilter);
    if (assigneeFilter) params.set('assignee', assigneeFilter);
    params.set('sort', sortField);
    params.set('order', sortOrder);
    params.set('page', String(effectivePage));
    params.set('limit', String(effectiveLimit));
    const base = debouncedSearch ? '/tasks/search' : '/tasks';
    return `${base}?${params.toString()}`;
  }, [
    debouncedSearch,
    statusFilter,
    priorityFilter,
    projectFilter,
    assigneeFilter,
    sortField,
    sortOrder,
    effectivePage,
    effectiveLimit,
  ]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);

    fetchTasks({
      keyword: debouncedSearch || undefined,
      status: statusFilter || undefined,
      priority: priorityFilter || undefined,
      project: projectFilter || undefined,
      assignee: assigneeFilter || undefined,
      sort: sortField,
      order: sortOrder,
      page: effectivePage,
      limit: effectiveLimit,
    })
      .then((res) => {
        if (cancelled) return;
        setTasks(res.data);
        setPagination(res.pagination);
        if (res.facets) {
          setProjects(res.facets.projects);
          setAssignees(res.facets.assignees);
          onFacetsLoaded(res.facets.projects, res.facets.assignees);
        }
      })
      .catch((err: Error) => {
        if (!cancelled) setLoadError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    debouncedSearch,
    statusFilter,
    priorityFilter,
    projectFilter,
    assigneeFilter,
    sortField,
    sortOrder,
    effectivePage,
    effectiveLimit,
    refreshKey,
    onFacetsLoaded,
  ]);

  const hasActiveFilters = Boolean(
    debouncedSearch || statusFilter || priorityFilter || projectFilter || assigneeFilter
  );

  function resetFilters() {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('');
    setPriorityFilter('');
    setProjectFilter('');
    setAssigneeFilter('');
    setPage(1);
  }

  async function handleQuickStatusChange(task: Task, nextStatus: TaskStatus) {
    if (task.status === nextStatus) return;
    setUpdatingId(task.id);
    try {
      await patchTaskRequest(task.id, { status: nextStatus });
      onTaskMutated(`${task.id} durumu "${STATUS_LABELS[nextStatus]}" olarak güncellendi.`);
    } catch (err) {
      onError((err as Error).message);
    } finally {
      setUpdatingId(null);
    }
  }

  const startIndex = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const endIndex = Math.min(pagination.page * pagination.limit, pagination.total);

  const metrics = [
    { label: 'Toplam görev', value: summary?.total ?? pagination.total, tone: 'text-ink' },
    { label: 'Beklemede', value: summary?.pending ?? 0, tone: 'text-amber-700 dark:text-amber-400' },
    { label: 'Devam ediyor', value: summary?.inProgress ?? 0, tone: 'text-sky-700 dark:text-sky-400' },
    { label: 'Tamamlandı', value: summary?.completed ?? 0, tone: 'text-emerald-700 dark:text-emerald-400' },
  ];

  const boardColumns: TaskStatus[] = ['pending', 'in_progress', 'completed'];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">Görevler</h1>
          <p className="mt-1 text-sm text-muted">
            Ekip görevlerini oluşturun, filtreleyin ve durumlarını canlı REST API üzerinden güncelleyin.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenInTester('GET', activeEndpointUrl)}
          className="inline-flex w-full min-w-0 items-center gap-1.5 text-left text-xs font-mono text-muted hover:text-brand sm:w-auto sm:max-w-[380px]"
          title={activeEndpointUrl}
        >
          <span className="min-w-0 flex-1 truncate">GET {activeEndpointUrl}</span>
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
        </button>
      </div>

      {/* Single-elevation 4-column KPI strip with even 1px hairlines on 2x2 and 1x4 */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-4">
        {metrics.map((item) => (
          <div key={item.label} className="bg-surface px-4 py-3.5 sm:px-5 sm:py-4">
            <p className="text-xs text-muted">{item.label}</p>
            <p className={`mt-1 font-mono text-xl font-semibold tabular-nums sm:mt-1.5 sm:text-2xl ${item.tone}`}>
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Workspace Filter & View Toolbar */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="tablist"
            aria-label="Durum filtresi"
            className="flex w-full max-w-full overflow-x-auto rounded-lg bg-subtle p-1 sm:inline-flex sm:w-auto"
          >
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab.value;
              return (
                <button
                  key={tab.label}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setStatusFilter(tab.value);
                    setPage(1);
                  }}
                  className={`flex-none rounded-md px-2.5 py-2 text-xs font-medium whitespace-nowrap sm:px-3 sm:py-1.5 ${
                    active ? 'bg-surface text-ink' : 'text-muted hover:text-ink'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex min-w-0 items-center gap-2">
            <div className="relative min-w-0 flex-1 lg:w-64">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Görev, açıklama veya kişi ara..."
                aria-label="Görev ara"
                className="h-10 w-full min-w-0 rounded-md border border-line bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-faint focus:border-brand focus:outline-none"
              />
            </div>

            <div className="inline-flex shrink-0 rounded-lg bg-subtle p-1">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                aria-pressed={viewMode === 'table'}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap sm:px-3 ${
                  viewMode === 'table' ? 'bg-surface text-ink' : 'text-muted hover:text-ink'
                }`}
              >
                Tablo
              </button>
              <button
                type="button"
                onClick={() => setViewMode('board')}
                aria-pressed={viewMode === 'board'}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap sm:px-3 ${
                  viewMode === 'board' ? 'bg-surface text-ink' : 'text-muted hover:text-ink'
                }`}
              >
                Pano
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2.5">
          <select
            aria-label="Önceliğe göre filtrele"
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 w-full min-w-0 rounded-md border border-line bg-surface px-2.5 text-xs font-medium text-ink focus:border-brand focus:outline-none sm:h-9 sm:w-auto sm:px-3"
          >
            <option value="">Tüm öncelikler</option>
            <option value="high">Yüksek öncelik</option>
            <option value="medium">Orta öncelik</option>
            <option value="low">Düşük öncelik</option>
          </select>

          <select
            aria-label="Projeye göre filtrele"
            value={projectFilter}
            onChange={(e) => {
              setProjectFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 w-full min-w-0 rounded-md border border-line bg-surface px-2.5 text-xs font-medium text-ink focus:border-brand focus:outline-none sm:h-9 sm:w-auto sm:px-3"
          >
            <option value="">Tüm projeler</option>
            {projects.map((proj) => (
              <option key={proj} value={proj}>
                {proj}
              </option>
            ))}
          </select>

          <select
            aria-label="Çalışana göre filtrele"
            value={assigneeFilter}
            onChange={(e) => {
              setAssigneeFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 w-full min-w-0 rounded-md border border-line bg-surface px-2.5 text-xs font-medium text-ink focus:border-brand focus:outline-none sm:h-9 sm:w-auto sm:px-3"
          >
            <option value="">Tüm çalışanlar</option>
            {assignees.map((person) => (
              <option key={person} value={person}>
                {person}
              </option>
            ))}
          </select>

          <select
            aria-label="Sıralama"
            value={sortOption}
            onChange={(e) => {
              setSortOption(e.target.value);
              setPage(1);
            }}
            className="h-10 w-full min-w-0 rounded-md border border-line bg-surface px-2.5 text-xs font-medium text-ink focus:border-brand focus:outline-none sm:ml-auto sm:h-9 sm:w-auto sm:px-3"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                Sırala: {opt.label}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="col-span-2 inline-flex h-9 items-center justify-center gap-1 rounded-md px-2.5 text-xs font-medium text-muted hover:bg-subtle hover:text-ink whitespace-nowrap sm:col-span-1"
            >
              <X className="h-3.5 w-3.5" />
              <span>Filtreleri temizle</span>
            </button>
          )}
        </div>
      </div>

      {/* Error State */}
      {loadError && (
        <div
          role="alert"
          className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300"
        >
          Görevler yüklenemedi: {loadError}
        </div>
      )}

      {/* Table View (Stacked list on mobile, high-density table on md+) */}
      {viewMode === 'table' && (
        <div className="overflow-hidden rounded-lg border border-line bg-surface">
          {/* Mobile stacked list */}
          <div className="md:hidden">
            {loading && (
              <div className="divide-y divide-line">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="space-y-2.5 px-4 py-4">
                    <div className="h-3 w-28 animate-pulse rounded bg-subtle" />
                    <div className="h-4 w-4/5 animate-pulse rounded bg-subtle" />
                    <div className="h-8 w-full animate-pulse rounded bg-subtle" />
                  </div>
                ))}
              </div>
            )}

            {!loading && tasks.length === 0 && (
              <div className="px-5 py-12 text-center">
                <p className="text-sm font-medium text-ink">
                  {hasActiveFilters
                    ? 'Seçili filtrelere uyan görev bulunamadı.'
                    : 'Henüz kayıtlı görev yok.'}
                </p>
                <p className="mt-1 text-xs text-muted">
                  {hasActiveFilters
                    ? 'Arama metnini veya filtreleri sıfırlayabilirsiniz.'
                    : 'İlk görevinizi oluşturarak başlayın.'}
                </p>
                <div className="mt-4">
                  {hasActiveFilters ? (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="h-10 rounded-md border border-line bg-canvas px-4 text-xs font-medium text-ink"
                    >
                      Filtreleri temizle
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onCreateTask}
                      className="h-10 rounded-md bg-brand px-4 text-xs font-medium text-brand-ink"
                    >
                      İlk görevi oluştur
                    </button>
                  )}
                </div>
              </div>
            )}

            {!loading && tasks.length > 0 && (
              <ul className="divide-y divide-line">
                {tasks.map((task) => {
                  const overdue = isTaskOverdue(task.dueDate, task.status);
                  return (
                    <li key={task.id} className="px-4 py-3.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-mono tabular-nums text-muted">
                          {task.id} · {task.project}
                        </span>
                        <span className={`shrink-0 font-medium ${PRIORITY_TEXT_CLASS[task.priority]}`}>
                          {PRIORITY_LABELS[task.priority]}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectTask(task.id)}
                        className="mt-1.5 block w-full text-left text-sm font-medium leading-snug text-ink hover:text-brand"
                      >
                        {task.title}
                      </button>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span className="min-w-0 truncate text-xs text-muted">
                          {task.assignee} ·{' '}
                          <span
                            className={`font-mono tabular-nums ${
                              overdue ? 'font-medium text-red-600 dark:text-red-400' : ''
                            }`}
                          >
                            {formatShortDate(task.dueDate)}
                          </span>
                        </span>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <select
                            aria-label={`${task.id} durumu`}
                            value={task.status}
                            disabled={updatingId === task.id}
                            onChange={(e) =>
                              handleQuickStatusChange(task, e.target.value as TaskStatus)
                            }
                            className={`h-8 rounded border border-line bg-canvas px-2 text-xs font-medium focus:border-brand focus:outline-none ${STATUS_TEXT_CLASS[task.status]}`}
                          >
                            <option value="pending" className="text-ink">Beklemede</option>
                            <option value="in_progress" className="text-ink">Devam Ediyor</option>
                            <option value="completed" className="text-ink">Tamamlandı</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => onEditTask(task)}
                            aria-label={`${task.id} düzenle`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded border border-line bg-canvas text-muted hover:text-ink"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[740px] border-collapse text-left">
              <thead>
                <tr className="border-b border-line text-xs font-medium text-muted">
                  <th className="w-[104px] px-4 py-3 font-medium">Kod</th>
                  <th className="px-4 py-3 font-medium">Görev</th>
                  <th className="w-[148px] px-4 py-3 font-medium">Atanan</th>
                  <th className="w-[104px] px-4 py-3 font-medium">Öncelik</th>
                  <th className="w-[152px] px-4 py-3 font-medium">Durum</th>
                  <th className="w-[130px] px-4 py-3 text-right font-medium">Teslim</th>
                  <th className="w-[56px] px-3 py-3 text-right font-medium">
                    <span className="sr-only">İşlemler</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-sm">
                {loading &&
                  Array.from({ length: 5 }).map((_, index) => (
                    <tr key={index} className="h-[54px]">
                      <td className="px-4 py-3">
                        <div className="h-3.5 w-14 animate-pulse rounded bg-subtle" />
                      </td>
                      <td className="px-4 py-3">
                        <div className="h-4 w-3/4 animate-pulse rounded bg-subtle" />
                      </td>
                      <td className="px-4 py-3">
                        <div className="h-3.5 w-20 animate-pulse rounded bg-subtle" />
                      </td>
                      <td className="px-4 py-3">
                        <div className="h-3.5 w-14 animate-pulse rounded bg-subtle" />
                      </td>
                      <td className="px-4 py-3">
                        <div className="h-7 w-28 animate-pulse rounded bg-subtle" />
                      </td>
                      <td className="px-4 py-3">
                        <div className="ml-auto h-3.5 w-20 animate-pulse rounded bg-subtle" />
                      </td>
                      <td className="px-3 py-3" />
                    </tr>
                  ))}

                {!loading && tasks.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-14 text-center">
                      <p className="text-sm font-medium text-ink">
                        {hasActiveFilters
                          ? 'Seçili filtrelere uyan görev bulunamadı.'
                          : 'Henüz kayıtlı görev yok.'}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        {hasActiveFilters
                          ? 'Arama metnini veya filtreleri sıfırlayarak tüm görevleri görebilirsiniz.'
                          : 'İlk görevinizi oluşturarak data/tasks.json dosyasını güncellemeye başlayın.'}
                      </p>
                      <div className="mt-4">
                        {hasActiveFilters ? (
                          <button
                            type="button"
                            onClick={resetFilters}
                            className="h-9 rounded-md border border-line bg-canvas px-4 text-xs font-medium text-ink hover:bg-subtle"
                          >
                            Filtreleri temizle
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={onCreateTask}
                            className="h-9 rounded-md bg-brand px-4 text-xs font-medium text-brand-ink hover:bg-brand-hover"
                          >
                            İlk görevi oluştur
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )}

                {!loading &&
                  tasks.map((task) => {
                    const overdue = isTaskOverdue(task.dueDate, task.status);
                    return (
                      <tr
                        key={task.id}
                        className="group hover:bg-subtle/50 transition-colors"
                      >
                        <td className="px-4 py-3 align-middle font-mono text-xs tabular-nums text-muted whitespace-nowrap">
                          {task.id}
                        </td>
                        <td className="px-4 py-3 align-middle">
                          <button
                            type="button"
                            onClick={() => onSelectTask(task.id)}
                            className="block max-w-md text-left focus-visible:outline-none focus-visible:underline"
                          >
                            <span className="block truncate font-medium text-ink group-hover:text-brand">
                              {task.title}
                            </span>
                            <span className="mt-0.5 block truncate text-xs text-faint">
                              {task.project}
                            </span>
                          </button>
                        </td>
                        <td className="px-4 py-3 align-middle whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span
                              aria-hidden="true"
                              className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-subtle font-mono text-[10px] font-medium text-muted"
                            >
                              {getInitials(task.assignee)}
                            </span>
                            <span className="truncate text-sm text-ink">{task.assignee}</span>
                          </div>
                        </td>
                        <td
                          className={`px-4 py-3 align-middle text-xs font-medium whitespace-nowrap ${PRIORITY_TEXT_CLASS[task.priority]}`}
                        >
                          {PRIORITY_LABELS[task.priority]}
                        </td>
                        <td className="px-4 py-3 align-middle whitespace-nowrap">
                          <select
                            aria-label={`${task.id} durumu`}
                            value={task.status}
                            disabled={updatingId === task.id}
                            onChange={(e) =>
                              handleQuickStatusChange(task, e.target.value as TaskStatus)
                            }
                            className={`h-8 rounded border border-transparent bg-transparent px-1.5 text-xs font-medium hover:border-line hover:bg-canvas focus:border-brand focus:bg-canvas focus:outline-none ${STATUS_TEXT_CLASS[task.status]}`}
                          >
                            <option value="pending" className="text-ink">Beklemede</option>
                            <option value="in_progress" className="text-ink">Devam Ediyor</option>
                            <option value="completed" className="text-ink">Tamamlandı</option>
                          </select>
                        </td>
                        <td
                          className={`px-4 py-3 text-right align-middle font-mono text-xs tabular-nums whitespace-nowrap ${
                            overdue ? 'text-red-600 dark:text-red-400 font-medium' : 'text-muted'
                          }`}
                        >
                          {formatShortDate(task.dueDate)}
                        </td>
                        <td className="px-3 py-3 text-right align-middle">
                          <button
                            type="button"
                            onClick={() => onEditTask(task)}
                            aria-label={`${task.id} düzenle`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-faint hover:bg-subtle hover:text-ink"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 border-t border-line px-4 py-3 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
            <span className="font-mono tabular-nums">
              {startIndex}–{endIndex} / {pagination.total} görev
            </span>

            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 whitespace-nowrap">
                <span>Sayfa başı</span>
                <select
                  value={limit}
                  onChange={(e) => {
                    setLimit(Number(e.target.value));
                    setPage(1);
                  }}
                  className="h-8 rounded-md border border-line bg-canvas px-2 font-mono text-xs tabular-nums text-ink focus:border-brand focus:outline-none"
                >
                  <option value={5}>5</option>
                  <option value={8}>8</option>
                  <option value={15}>15</option>
                  <option value={50}>50</option>
                </select>
              </label>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={!pagination.hasPrev || loading}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  aria-label="Önceki sayfa"
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-line bg-canvas text-ink hover:bg-subtle disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="px-2 font-mono tabular-nums text-ink">
                  {pagination.page} / {pagination.totalPages}
                </span>
                <button
                  type="button"
                  disabled={!pagination.hasNext || loading}
                  onClick={() => setPage((p) => p + 1)}
                  aria-label="Sonraki sayfa"
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-line bg-canvas text-ink hover:bg-subtle disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Flat 3-Column Board View (no nested bordered cards) */}
      {viewMode === 'board' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {boardColumns.map((columnStatus) => {
            const columnTasks = tasks.filter((item) => item.status === columnStatus);
            return (
              <section
                key={columnStatus}
                className="flex flex-col overflow-hidden rounded-lg border border-line bg-surface"
              >
                <div className="flex items-center justify-between border-b border-line px-4 py-3">
                  <h2 className={`text-sm font-semibold ${STATUS_TEXT_CLASS[columnStatus]}`}>
                    {STATUS_LABELS[columnStatus]}
                  </h2>
                  <span className="font-mono text-xs tabular-nums text-muted">
                    {columnTasks.length}
                  </span>
                </div>

                {loading ? (
                  <div className="space-y-4 p-4">
                    <div className="h-14 animate-pulse rounded bg-subtle" />
                    <div className="h-14 animate-pulse rounded bg-subtle" />
                  </div>
                ) : columnTasks.length === 0 ? (
                  <div className="px-4 py-10 text-center text-xs text-faint">
                    Bu sütunda görev yok.
                  </div>
                ) : (
                  <ul className="divide-y divide-line">
                    {columnTasks.map((task) => (
                      <li key={task.id} className="px-4 py-3.5 hover:bg-subtle/40 transition-colors">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-mono tabular-nums text-faint">
                            {task.id} · {task.project}
                          </span>
                          <span className={`font-medium ${PRIORITY_TEXT_CLASS[task.priority]}`}>
                            {PRIORITY_LABELS[task.priority]}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onSelectTask(task.id)}
                          className="mt-1.5 block text-left text-sm font-medium leading-snug text-ink hover:text-brand"
                        >
                          {task.title}
                        </button>

                        <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted">
                          <span className="truncate">
                            {task.assignee} ·{' '}
                            <span className="font-mono tabular-nums">
                              {formatShortDate(task.dueDate)}
                            </span>
                          </span>
                          <select
                            aria-label={`${task.id} sütun değiştir`}
                            value={task.status}
                            disabled={updatingId === task.id}
                            onChange={(e) =>
                              handleQuickStatusChange(task, e.target.value as TaskStatus)
                            }
                            className="h-7 rounded border border-line bg-canvas px-1.5 text-[11px] text-ink focus:border-brand focus:outline-none"
                          >
                            <option value="pending">Beklemede</option>
                            <option value="in_progress">Devam Ediyor</option>
                            <option value="completed">Tamamlandı</option>
                          </select>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
