import { ArrowUpRight, RefreshCw, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { clearLogsRequest, fetchLogs } from '../api/client';
import type { HttpMethod, RequestLog } from '../types';
import {
  METHOD_TEXT_CLASS,
  formatDateTime,
  statusCodeTextClass,
} from '../utils/format';

interface LogsViewProps {
  refreshKey: number;
  onLogsCountChange: (count: number) => void;
  onOpenInTester: (method: HttpMethod, path: string) => void;
  onGoToTester: () => void;
  onNotify: (message: string, tone: 'success' | 'error') => void;
}

const METHOD_FILTERS = ['', 'GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;

export function LogsView({
  refreshKey,
  onLogsCountChange,
  onOpenInTester,
  onGoToTester,
  onNotify,
}: LogsViewProps) {
  const [methodFilter, setMethodFilter] = useState<string>('');
  const [logs, setLogs] = useState<RequestLog[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [clearing, setClearing] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchLogs(methodFilter || undefined);
      setLogs(res.data);
      setTotal(res.total);
      onLogsCountChange(res.total);
    } catch (err) {
      onNotify((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, [methodFilter, onLogsCountChange, onNotify]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs, refreshKey]);

  async function handleClear() {
    setClearing(true);
    try {
      await clearLogsRequest();
      setLogs([]);
      setTotal(0);
      onLogsCountChange(0);
      setConfirmClear(false);
      onNotify('İstek logları temizlendi.', 'success');
    } catch (err) {
      onNotify((err as Error).message, 'error');
    } finally {
      setClearing(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">İstek Logları</h1>
          <p className="mt-1 text-sm text-muted">
            Logger middleware tarafından sunucu konsoluna ve <span className="font-mono text-xs">data/logs.json</span> dosyasına yazılan gerçek API çağrıları.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void loadLogs()}
            disabled={loading}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-surface px-3 text-xs font-medium text-ink hover:bg-subtle whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Yenile</span>
          </button>

          {total > 0 &&
            (confirmClear ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="h-9 rounded-md border border-line bg-surface px-2.5 text-xs font-medium text-ink hover:bg-subtle whitespace-nowrap"
                >
                  Vazgeç
                </button>
                <button
                  type="button"
                  disabled={clearing}
                  onClick={() => void handleClear()}
                  className="h-9 rounded-md bg-red-600 px-3 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-60 whitespace-nowrap"
                >
                  Temizle
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-surface px-3 text-xs font-medium text-red-600 hover:bg-red-500/10 dark:text-red-400 whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Logları temizle</span>
              </button>
            ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="HTTP metoduna göre filtrele"
          className="flex w-full max-w-full overflow-x-auto rounded-lg bg-subtle p-1 sm:inline-flex sm:w-auto"
        >
          {METHOD_FILTERS.map((m) => {
            const active = methodFilter === m;
            return (
              <button
                key={m || 'ALL'}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMethodFilter(m)}
                className={`flex-none rounded-md px-3 py-2 font-mono text-xs font-medium whitespace-nowrap sm:py-1.5 ${
                  active ? 'bg-surface text-ink' : 'text-muted hover:text-ink'
                }`}
              >
                {m || 'Tümü'}
              </button>
            );
          })}
        </div>

        <span className="font-mono text-xs tabular-nums text-muted">
          {logs.length} / {total} kayıt
        </span>
      </div>

      <div className="overflow-hidden rounded-lg border border-line bg-surface">
        {/* Mobile stacked log list */}
        <div className="md:hidden">
          {loading && (
            <div className="divide-y divide-line">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="space-y-2 px-4 py-3.5">
                  <div className="h-3.5 w-32 animate-pulse rounded bg-subtle" />
                  <div className="h-3.5 w-full animate-pulse rounded bg-subtle" />
                </div>
              ))}
            </div>
          )}

          {!loading && logs.length === 0 && (
            <div className="px-5 py-12 text-center">
              <p className="text-sm font-medium text-ink">
                {methodFilter
                  ? `${methodFilter} metoduna ait kayıt bulunamadı.`
                  : 'Henüz kaydedilmiş API isteği yok.'}
              </p>
              <p className="mt-1 text-xs text-muted">
                Görevler veya raporlar üzerinde yapılan her istek burada görünür.
              </p>
              <button
                type="button"
                onClick={onGoToTester}
                className="mt-4 h-10 rounded-md border border-line bg-canvas px-4 text-xs font-medium text-ink"
              >
                API Testini aç
              </button>
            </div>
          )}

          {!loading && logs.length > 0 && (
            <ul className="divide-y divide-line font-mono text-xs tabular-nums">
              {logs.map((entry) => {
                const canReplay = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(entry.method);
                return (
                  <li key={entry.id} className="space-y-1.5 px-4 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`font-semibold ${METHOD_TEXT_CLASS[entry.method] ?? 'text-ink'}`}>
                        {entry.method}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className={`font-semibold ${statusCodeTextClass(entry.statusCode)}`}>
                          {entry.statusCode}
                        </span>
                        <span aria-hidden="true" className="text-faint">·</span>
                        <span className="text-muted">{entry.durationMs.toFixed(1)} ms</span>
                      </div>
                    </div>
                    <p className="break-all text-ink">{entry.endpoint}</p>
                    <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px] text-muted">
                      <span>{formatDateTime(entry.timestamp)}</span>
                      {canReplay && (
                        <button
                          type="button"
                          onClick={() => onOpenInTester(entry.method as HttpMethod, entry.endpoint)}
                          className="inline-flex items-center gap-1 font-sans text-xs font-medium text-brand"
                        >
                          <span>Dene</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[680px] border-collapse text-left">
            <thead>
              <tr className="border-b border-line text-xs text-muted">
                <th className="w-[180px] px-4 py-3 font-medium">Zaman damgası</th>
                <th className="w-[88px] px-4 py-3 font-medium">Metot</th>
                <th className="px-4 py-3 font-medium">Endpoint</th>
                <th className="w-[84px] px-4 py-3 text-right font-medium">Durum</th>
                <th className="w-[96px] px-4 py-3 text-right font-medium">Süre</th>
                <th className="w-[48px] px-3 py-3 text-right font-medium">
                  <span className="sr-only">Tekrar dene</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line font-mono text-xs tabular-nums">
              {loading &&
                Array.from({ length: 6 }).map((_, idx) => (
                  <tr key={idx} className="h-10">
                    <td className="px-4 py-2.5">
                      <div className="h-3.5 w-32 animate-pulse rounded bg-subtle" />
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="h-3.5 w-10 animate-pulse rounded bg-subtle" />
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="h-3.5 w-56 animate-pulse rounded bg-subtle" />
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="ml-auto h-3.5 w-8 animate-pulse rounded bg-subtle" />
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="ml-auto h-3.5 w-12 animate-pulse rounded bg-subtle" />
                    </td>
                    <td />
                  </tr>
                ))}

              {!loading && logs.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-14 text-center font-sans">
                    <p className="text-sm font-medium text-ink">
                      {methodFilter
                        ? `${methodFilter} metoduna ait kayıt bulunamadı.`
                        : 'Henüz kaydedilmiş API isteği yok.'}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Görevler veya raporlar üzerinde yapılan her istek burada otomatik listelenir.
                    </p>
                    <button
                      type="button"
                      onClick={onGoToTester}
                      className="mt-4 h-9 rounded-md border border-line bg-canvas px-4 text-xs font-medium text-ink hover:bg-subtle"
                    >
                      API Testini aç
                    </button>
                  </td>
                </tr>
              )}

              {!loading &&
                logs.map((entry) => {
                  const canReplay = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(entry.method);
                  return (
                    <tr key={entry.id} className="hover:bg-subtle/40 transition-colors">
                      <td className="px-4 py-2.5 text-muted whitespace-nowrap">
                        {formatDateTime(entry.timestamp)}
                      </td>
                      <td
                        className={`px-4 py-2.5 font-semibold whitespace-nowrap ${
                          METHOD_TEXT_CLASS[entry.method] ?? 'text-ink'
                        }`}
                      >
                        {entry.method}
                      </td>
                      <td className="max-w-md truncate px-4 py-2.5 text-ink" title={entry.endpoint}>
                        {entry.endpoint}
                      </td>
                      <td
                        className={`px-4 py-2.5 text-right font-semibold whitespace-nowrap ${statusCodeTextClass(
                          entry.statusCode
                        )}`}
                      >
                        {entry.statusCode}
                      </td>
                      <td className="px-4 py-2.5 text-right text-muted whitespace-nowrap">
                        {entry.durationMs.toFixed(1)} ms
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        {canReplay && (
                          <button
                            type="button"
                            onClick={() => onOpenInTester(entry.method as HttpMethod, entry.endpoint)}
                            aria-label={`${entry.method} ${entry.endpoint} isteğini test aracında aç`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded text-faint hover:bg-subtle hover:text-ink"
                          >
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
