import { ArrowUpRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  fetchCompletedReport,
  fetchPendingReport,
  fetchSummaryReport,
} from '../api/client';
import type {
  CompletedReportResponse,
  HttpMethod,
  PendingReportResponse,
  TaskSummaryReport,
} from '../types';
import {
  PRIORITY_LABELS,
  PRIORITY_TEXT_CLASS,
  STATUS_LABELS,
  STATUS_TEXT_CLASS,
  formatShortDate,
} from '../utils/format';

interface ReportsViewProps {
  refreshKey: number;
  onFilterByAssignee: (assignee: string) => void;
  onSelectTask: (id: string) => void;
  onOpenInTester: (method: HttpMethod, path: string) => void;
}

export function ReportsView({
  refreshKey,
  onFilterByAssignee,
  onSelectTask,
  onOpenInTester,
}: ReportsViewProps) {
  const [summary, setSummary] = useState<TaskSummaryReport | null>(null);
  const [completed, setCompleted] = useState<CompletedReportResponse | null>(null);
  const [pending, setPending] = useState<PendingReportResponse | null>(null);
  const [activeList, setActiveList] = useState<'pending' | 'completed'>('pending');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([fetchSummaryReport(), fetchCompletedReport(), fetchPendingReport()])
      .then(([summaryData, completedData, pendingData]) => {
        if (cancelled) return;
        setSummary(summaryData);
        setCompleted(completedData);
        setPending(pendingData);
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
  }, [refreshKey]);

  const total = summary?.total ?? 0;

  const statusBars = [
    {
      label: 'Tamamlandı',
      count: summary?.completed ?? 0,
      fill: 'bg-emerald-600 dark:bg-emerald-500',
    },
    {
      label: 'Devam ediyor',
      count: summary?.inProgress ?? 0,
      fill: 'bg-sky-600 dark:bg-sky-400',
    },
    {
      label: 'Beklemede',
      count: summary?.pending ?? 0,
      fill: 'bg-amber-600 dark:bg-amber-400',
    },
  ];

  const priorityBars = [
    {
      label: 'Yüksek öncelik',
      count: summary?.byPriority.high ?? 0,
      fill: 'bg-red-600 dark:bg-red-500',
    },
    {
      label: 'Orta öncelik',
      count: summary?.byPriority.medium ?? 0,
      fill: 'bg-amber-600 dark:bg-amber-400',
    },
    {
      label: 'Düşük öncelik',
      count: summary?.byPriority.low ?? 0,
      fill: 'bg-neutral-500 dark:bg-neutral-400',
    },
  ];

  const listTasks = activeList === 'completed' ? completed?.data ?? [] : pending?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">Raporlar</h1>
          <p className="mt-1 text-sm text-muted">
            Özet istatistikler doğrudan raporlama uç noktalarından canlı hesaplanır.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-xs text-muted">
          <button
            type="button"
            onClick={() => onOpenInTester('GET', '/reports/summary')}
            className="inline-flex items-center gap-1 hover:text-brand whitespace-nowrap"
          >
            <span>/reports/summary</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onOpenInTester('GET', '/reports/completed')}
            className="inline-flex items-center gap-1 hover:text-brand whitespace-nowrap"
          >
            <span>/reports/completed</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onOpenInTester('GET', '/reports/pending')}
            className="inline-flex items-center gap-1 hover:text-brand whitespace-nowrap"
          >
            <span>/reports/pending</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300"
        >
          Raporlar yüklenemedi: {error}
        </div>
      )}

      {/* Top KPI Row */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-4">
        <div className="bg-surface px-4 py-3.5 sm:px-5 sm:py-4">
          <p className="text-xs text-muted">Tamamlanma oranı</p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-brand sm:mt-1.5 sm:text-2xl">
            {loading ? '—' : `%${summary?.completionRate ?? 0}`}
          </p>
        </div>
        <div className="bg-surface px-4 py-3.5 sm:px-5 sm:py-4">
          <p className="text-xs text-muted">Tamamlanan</p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-ink sm:mt-1.5 sm:text-2xl">
            {loading ? '—' : completed?.count ?? 0}
          </p>
        </div>
        <div className="bg-surface px-4 py-3.5 sm:px-5 sm:py-4">
          <p className="text-xs text-muted">Açık görev</p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-ink sm:mt-1.5 sm:text-2xl">
            {loading ? '—' : pending?.count ?? 0}
          </p>
        </div>
        <div className="bg-surface px-4 py-3.5 sm:px-5 sm:py-4">
          <p className="text-xs text-muted">Teslimi geciken</p>
          <p
            className={`mt-1 font-mono text-xl font-semibold tabular-nums sm:mt-1.5 sm:text-2xl ${
              (summary?.overdue ?? 0) > 0 ? 'text-red-600 dark:text-red-400' : 'text-ink'
            }`}
          >
            {loading ? '—' : summary?.overdue ?? 0}
          </p>
        </div>
      </div>

      {/* Distribution Bars */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-line bg-surface p-6">
          <div className="flex items-baseline justify-between">
            <h2 className="text-base font-semibold text-ink">Durum dağılımı</h2>
            <span className="font-mono text-xs tabular-nums text-muted">
              Toplam {total} görev
            </span>
          </div>

          <div className="mt-5 space-y-4">
            {statusBars.map((bar) => {
              const pct = total > 0 ? Math.round((bar.count / total) * 100) : 0;
              return (
                <div key={bar.label}>
                  <div className="flex items-baseline justify-between text-sm">
                    <span className="text-ink">{bar.label}</span>
                    <span className="font-mono text-xs tabular-nums text-muted">
                      {bar.count} · %{pct}
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-subtle">
                    <div
                      className={`h-full rounded-full ${bar.fill} transition-all duration-200`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-lg border border-line bg-surface p-6">
          <div className="flex items-baseline justify-between">
            <h2 className="text-base font-semibold text-ink">Öncelik dağılımı</h2>
            <span className="font-mono text-xs tabular-nums text-muted">
              Toplam {total} görev
            </span>
          </div>

          <div className="mt-5 space-y-4">
            {priorityBars.map((bar) => {
              const pct = total > 0 ? Math.round((bar.count / total) * 100) : 0;
              return (
                <div key={bar.label}>
                  <div className="flex items-baseline justify-between text-sm">
                    <span className="text-ink">{bar.label}</span>
                    <span className="font-mono text-xs tabular-nums text-muted">
                      {bar.count} · %{pct}
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-subtle">
                    <div
                      className={`h-full rounded-full ${bar.fill} transition-all duration-200`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Team & Project Breakdown Tables */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="overflow-hidden rounded-lg border border-line bg-surface">
          <div className="border-b border-line px-5 py-4">
            <h2 className="text-base font-semibold text-ink">Çalışan bazlı iş yükü</h2>
            <p className="mt-0.5 text-xs text-muted">
              İlgili kişinin görevlerini filtrelemek için satıra tıklayın.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs text-muted">
                  <th className="px-3.5 py-2.5 font-medium sm:px-5">Çalışan</th>
                  <th className="px-2 py-2.5 text-right font-medium sm:px-3">Bekleyen</th>
                  <th className="px-2 py-2.5 text-right font-medium sm:px-3">Devam</th>
                  <th className="px-2 py-2.5 text-right font-medium sm:px-3">Biten</th>
                  <th className="px-3.5 py-2.5 text-right font-medium sm:px-5">Toplam</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {(summary?.byAssignee ?? []).map((row) => (
                  <tr
                    key={row.assignee}
                    onClick={() => onFilterByAssignee(row.assignee)}
                    className="cursor-pointer hover:bg-subtle/60 transition-colors"
                  >
                    <td className="px-3.5 py-3 font-medium text-ink sm:px-5">{row.assignee}</td>
                    <td className="px-2 py-3 text-right font-mono text-xs tabular-nums text-muted sm:px-3">
                      {row.pending}
                    </td>
                    <td className="px-2 py-3 text-right font-mono text-xs tabular-nums text-muted sm:px-3">
                      {row.inProgress}
                    </td>
                    <td className="px-2 py-3 text-right font-mono text-xs tabular-nums text-green-700 dark:text-green-400 sm:px-3">
                      {row.completed}
                    </td>
                    <td className="px-3.5 py-3 text-right font-mono text-xs font-medium tabular-nums text-ink sm:px-5">
                      {row.total}
                    </td>
                  </tr>
                ))}
                {!loading && (summary?.byAssignee.length ?? 0) === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-xs text-faint">
                      Görüntülenecek veri yok.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="overflow-hidden rounded-lg border border-line bg-surface">
          <div className="border-b border-line px-5 py-4">
            <h2 className="text-base font-semibold text-ink">Proje bazlı özet</h2>
            <p className="mt-0.5 text-xs text-muted">
              Aktif projelerdeki açık ve tamamlanmış görev dağılımı.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs text-muted">
                  <th className="px-5 py-2.5 font-medium">Proje</th>
                  <th className="px-3 py-2.5 text-right font-medium">Açık</th>
                  <th className="px-3 py-2.5 text-right font-medium">Biten</th>
                  <th className="px-5 py-2.5 text-right font-medium">Oran</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {(summary?.byProject ?? []).map((row) => {
                  const pct = row.total > 0 ? Math.round((row.completed / row.total) * 100) : 0;
                  return (
                    <tr key={row.project}>
                      <td className="px-5 py-3 font-medium text-ink">{row.project}</td>
                      <td className="px-3 py-3 text-right font-mono text-xs tabular-nums text-muted">
                        {row.open}
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-xs tabular-nums text-emerald-700 dark:text-emerald-400">
                        {row.completed}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs font-medium tabular-nums text-ink">
                        %{pct}
                      </td>
                    </tr>
                  );
                })}
                {!loading && (summary?.byProject.length ?? 0) === 0 && (
                  <tr>
                    <td colSpan={4} className="px-5 py-8 text-center text-xs text-faint">
                      Görüntülenecek veri yok.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Pending / Completed Lists */}
      <section className="overflow-hidden rounded-lg border border-line bg-surface">
        <div className="flex flex-col gap-2.5 border-b border-line px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4">
          <div className="grid w-full grid-cols-2 rounded-lg bg-subtle p-1 sm:inline-flex sm:w-auto">
            <button
              type="button"
              onClick={() => setActiveList('pending')}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap sm:px-3 ${
                activeList === 'pending' ? 'bg-surface text-ink' : 'text-muted hover:text-ink'
              }`}
            >
              Bekleyen ({pending?.count ?? 0})
            </button>
            <button
              type="button"
              onClick={() => setActiveList('completed')}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap sm:px-3 ${
                activeList === 'completed' ? 'bg-surface text-ink' : 'text-muted hover:text-ink'
              }`}
            >
              Tamamlanan ({completed?.count ?? 0})
            </button>
          </div>
          <span className="font-mono text-xs text-muted">
            GET /reports/{activeList}
          </span>
        </div>

        <ul className="divide-y divide-line">
          {listTasks.map((task) => (
            <li key={task.id} className="px-4 py-3.5 hover:bg-subtle/40 transition-colors sm:px-5">
              <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => onSelectTask(task.id)}
                  className="text-left text-sm font-medium text-ink hover:text-brand"
                >
                  <span className="mr-2 font-mono text-xs text-muted">{task.id}</span>
                  {task.title}
                </button>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted sm:shrink-0">
                  <span>{task.assignee}</span>
                  <span aria-hidden="true">·</span>
                  <span className={PRIORITY_TEXT_CLASS[task.priority]}>
                    {PRIORITY_LABELS[task.priority]}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className={STATUS_TEXT_CLASS[task.status]}>
                    {STATUS_LABELS[task.status]}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{formatShortDate(task.dueDate)}</span>
                </div>
              </div>
            </li>
          ))}
          {!loading && listTasks.length === 0 && (
            <li className="px-5 py-10 text-center text-xs text-faint">
              Bu raporda listelenecek görev yok.
            </li>
          )}
        </ul>
      </section>
    </div>
  );
}
