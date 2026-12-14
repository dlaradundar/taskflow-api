import { useCallback, useEffect, useState } from 'react';
import { fetchLogs, fetchSummaryReport } from './api/client';
import { ApiTesterView } from './components/ApiTesterView';
import { DocsView } from './components/DocsView';
import { LogsView } from './components/LogsView';
import { ReportsView } from './components/ReportsView';
import { Sidebar } from './components/Sidebar';
import { TaskDetailDrawer } from './components/TaskDetailDrawer';
import { TaskModal } from './components/TaskModal';
import { TasksView } from './components/TasksView';
import { TopBar } from './components/TopBar';
import type {
  ActiveSection,
  HttpMethod,
  Task,
  TaskSummaryReport,
  ThemeMode,
  ToastItem,
} from './types';

const VALID_SECTIONS: ActiveSection[] = ['tasks', 'reports', 'tester', 'logs', 'docs'];

function readInitialSection(): ActiveSection {
  if (typeof window === 'undefined') return 'tasks';
  const raw = window.location.hash.replace('#', '') as ActiveSection;
  return VALID_SECTIONS.includes(raw) ? raw : 'tasks';
}

function readInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    return localStorage.getItem('taskflow-theme-v2') === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export default function App() {
  const [active, setActive] = useState<ActiveSection>(readInitialSection);
  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [refreshKey, setRefreshKey] = useState(0);
  const [logRefreshKey, setLogRefreshKey] = useState(0);
  const [summary, setSummary] = useState<TaskSummaryReport | null>(null);
  const [logsCount, setLogsCount] = useState(0);
  const [knownProjects, setKnownProjects] = useState<string[]>([]);
  const [knownAssignees, setKnownAssignees] = useState<string[]>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [pendingAssigneeFilter, setPendingAssigneeFilter] = useState<string | null>(null);
  const [testerRequest, setTesterRequest] = useState<{
    method: HttpMethod;
    path: string;
    body?: string;
    nonce: number;
  } | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('taskflow-theme-v2', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    const onHashChange = () => {
      setActive(readInitialSection());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((section: ActiveSection) => {
    setActive(section);
    if (window.location.hash !== `#${section}`) {
      window.history.replaceState(null, '', `#${section}`);
    }
  }, []);

  const notify = useCallback((message: string, tone: ToastItem['tone'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3200);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchSummaryReport()
      .then((data) => {
        if (!cancelled) setSummary(data);
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  useEffect(() => {
    let cancelled = false;
    fetchLogs()
      .then((res) => {
        if (!cancelled) setLogsCount(res.total);
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [refreshKey, logRefreshKey]);

  const handleOpenCreate = useCallback(() => {
    setEditingTask(null);
    setModalOpen(true);
  }, []);

  const handleOpenEdit = useCallback((task: Task) => {
    setSelectedTaskId(null);
    setEditingTask(task);
    setModalOpen(true);
  }, []);

  const handleSaved = useCallback(
    (task: Task, mode: 'create' | 'edit') => {
      setModalOpen(false);
      setEditingTask(null);
      setRefreshKey((k) => k + 1);
      notify(
        mode === 'create' ? `${task.id} görevi oluşturuldu.` : `${task.id} görevi güncellendi.`,
        'success'
      );
    },
    [notify]
  );

  const handleOpenInTester = useCallback(
    (method: HttpMethod, path: string, body?: string) => {
      setSelectedTaskId(null);
      setTesterRequest({ method, path, body, nonce: Date.now() });
      navigate('tester');
    },
    [navigate]
  );

  const handleFilterByAssignee = useCallback(
    (assignee: string) => {
      setPendingAssigneeFilter(assignee);
      navigate('tasks');
    },
    [navigate]
  );

  const handleConsumeInitialAssignee = useCallback(() => {
    setPendingAssigneeFilter(null);
  }, []);

  const handleFacetsLoaded = useCallback((projects: string[], assignees: string[]) => {
    setKnownProjects(projects);
    setKnownAssignees(assignees);
  }, []);

  const latestTaskId = summary?.recentTasks[0]?.id ?? 'TSK-101';

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Sidebar
        active={active}
        onSelect={navigate}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        counts={{
          tasks: summary?.total ?? 0,
          logs: logsCount,
        }}
      />

      <div className="flex min-h-screen flex-col lg:pl-[248px]">
        <TopBar
          active={active}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onCreateTask={handleOpenCreate}
        />

        <main className="mx-auto w-full max-w-[1220px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {active === 'tasks' && (
            <TasksView
              refreshKey={refreshKey}
              summary={summary}
              initialAssigneeFilter={pendingAssigneeFilter}
              onConsumeInitialAssignee={handleConsumeInitialAssignee}
              onFacetsLoaded={handleFacetsLoaded}
              onSelectTask={(id) => setSelectedTaskId(id)}
              onEditTask={handleOpenEdit}
              onCreateTask={handleOpenCreate}
              onTaskMutated={(msg) => {
                setRefreshKey((k) => k + 1);
                notify(msg, 'success');
              }}
              onError={(msg) => notify(msg, 'error')}
              onOpenInTester={(method, path) => handleOpenInTester(method, path)}
            />
          )}

          {active === 'reports' && (
            <ReportsView
              refreshKey={refreshKey}
              onFilterByAssignee={handleFilterByAssignee}
              onSelectTask={(id) => setSelectedTaskId(id)}
              onOpenInTester={(method, path) => handleOpenInTester(method, path)}
            />
          )}

          {active === 'tester' && (
            <ApiTesterView
              externalRequest={testerRequest}
              latestTaskId={latestTaskId}
              onApiMutated={() => setRefreshKey((k) => k + 1)}
              onRequestCompleted={() => setLogRefreshKey((k) => k + 1)}
            />
          )}

          {active === 'logs' && (
            <LogsView
              refreshKey={logRefreshKey + refreshKey}
              onLogsCountChange={setLogsCount}
              onOpenInTester={(method, path) => handleOpenInTester(method, path)}
              onGoToTester={() => navigate('tester')}
              onNotify={(msg, tone) => notify(msg, tone)}
            />
          )}

          {active === 'docs' && (
            <DocsView onOpenInTester={handleOpenInTester} />
          )}
        </main>
      </div>

      <TaskModal
        open={modalOpen}
        editingTask={editingTask}
        knownProjects={knownProjects}
        knownAssignees={knownAssignees}
        onClose={() => {
          setModalOpen(false);
          setEditingTask(null);
        }}
        onSaved={handleSaved}
      />

      <TaskDetailDrawer
        taskId={selectedTaskId}
        onClose={() => setSelectedTaskId(null)}
        onEdit={handleOpenEdit}
        onUpdated={(task) => {
          setRefreshKey((k) => k + 1);
          notify(`${task.id} güncellendi.`, 'success');
        }}
        onDeleted={(task) => {
          setSelectedTaskId(null);
          setRefreshKey((k) => k + 1);
          notify(`${task.id} silindi.`, 'info');
        }}
        onOpenInTester={(method, path) => handleOpenInTester(method, path)}
      />

      {/* Live Toast Region */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed inset-x-4 bottom-4 z-50 flex flex-col gap-2 sm:inset-x-auto sm:bottom-5 sm:right-5 sm:max-w-sm"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`rounded-md border px-4 py-2.5 text-sm ${
                toast.tone === 'error'
                  ? 'border-red-500/40 bg-surface text-red-700 dark:text-red-300'
                  : toast.tone === 'success'
                    ? 'border-brand/40 bg-surface text-ink'
                    : 'border-line bg-surface text-ink'
              }`}
            >
              {toast.message}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
