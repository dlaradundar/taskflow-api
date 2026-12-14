import { Check, ChevronDown, Copy, Send } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { ApiPreset, HttpMethod } from '../types';
import { METHOD_TEXT_CLASS, formatBytes, statusCodeTextClass } from '../utils/format';

interface ApiTesterViewProps {
  externalRequest: { method: HttpMethod; path: string; body?: string; nonce: number } | null;
  latestTaskId: string;
  onApiMutated: () => void;
  onRequestCompleted: () => void;
}

interface LiveResponse {
  status: number;
  statusText: string;
  durationMs: number;
  sizeBytes: number;
  bodyText: string;
  headers: Array<[string, string]>;
  timestamp: string;
}

const GROUP_LABELS: Record<ApiPreset['group'], string> = {
  crud: 'Zorunlu CRUD',
  advanced: 'İsteğe bağlı filtre ve arama',
  validation: 'Doğrulama testi (400)',
  reports: 'Raporlama servisleri',
};

function buildPresets(sampleId: string): ApiPreset[] {
  return [
    {
      id: 'create-task',
      group: 'crud',
      label: 'Görev ekle',
      scope: 'Zorunlu',
      method: 'POST',
      path: '/tasks',
      description: 'Yeni bir görev oluşturur ve 201 Created döndürür.',
      body: JSON.stringify(
        {
          title: 'Canlı API test görevini ekle',
          description: 'Express REST API üzerinden JSON dosyasına yeni görev yazma testi.',
          priority: 'high',
          assignee: 'Musa',
          project: 'TaskFlow API',
          dueDate: '2026-12-24',
        },
        null,
        2
      ),
    },
    {
      id: 'list-tasks',
      group: 'crud',
      label: 'Tüm görevleri listele',
      scope: 'Zorunlu',
      method: 'GET',
      path: '/tasks',
      description: 'Kayıtlı tüm görevleri üst veriyle birlikte getirir.',
    },
    {
      id: 'get-task',
      group: 'crud',
      label: 'Görev detayı',
      scope: 'Zorunlu',
      method: 'GET',
      path: `/tasks/${sampleId}`,
      description: 'Belirtilen kimliğe ait tekil görev kaydını döndürür.',
    },
    {
      id: 'put-task',
      group: 'crud',
      label: 'Görevi tam güncelle',
      scope: 'Zorunlu',
      method: 'PUT',
      path: `/tasks/${sampleId}`,
      description: 'Görevin tüm zorunlu alanlarını yeniden yazar.',
      body: JSON.stringify(
        {
          title: 'Güncellenmiş görev başlığı',
          description: 'PUT isteği ile görev bilgileri başarıyla güncellendi.',
          status: 'in_progress',
          priority: 'medium',
          assignee: 'Musa',
          project: 'TaskFlow API',
          dueDate: '2026-12-26',
        },
        null,
        2
      ),
    },
    {
      id: 'patch-task',
      group: 'crud',
      label: 'Görevi kısmi güncelle',
      scope: 'Zorunlu',
      method: 'PATCH',
      path: `/tasks/${sampleId}`,
      description: 'Yalnızca gönderilen alanları (örn. status) günceller.',
      body: JSON.stringify({ status: 'completed' }, null, 2),
    },
    {
      id: 'delete-task',
      group: 'crud',
      label: 'Görevi sil',
      scope: 'Zorunlu',
      method: 'DELETE',
      path: `/tasks/${sampleId}`,
      description: 'Belirtilen kimliğe sahip görevi sistemden kaldırır.',
    },
    {
      id: 'filter-status',
      group: 'advanced',
      label: 'Duruma göre filtrele',
      scope: 'İsteğe Bağlı',
      method: 'GET',
      path: '/tasks?status=completed',
      description: 'Yalnızca tamamlanan görevleri listeler.',
    },
    {
      id: 'filter-priority',
      group: 'advanced',
      label: 'Önceliğe göre filtrele',
      scope: 'İsteğe Bağlı',
      method: 'GET',
      path: '/tasks?priority=high',
      description: 'Yüksek öncelikli görevleri listeler.',
    },
    {
      id: 'search-tasks',
      group: 'advanced',
      label: 'Görev arama',
      scope: 'İsteğe Bağlı',
      method: 'GET',
      path: '/tasks/search?keyword=backend',
      description: 'Başlık, açıklama, proje ve çalışanda anahtar kelime arar.',
    },
    {
      id: 'assignee-tasks',
      group: 'advanced',
      label: 'Kullanıcı bazlı listele',
      scope: 'İsteğe Bağlı',
      method: 'GET',
      path: '/tasks/assignee/musa',
      description: 'Belirli çalışana atanmış görevleri getirir.',
    },
    {
      id: 'paginate-tasks',
      group: 'advanced',
      label: 'Sayfalama',
      scope: 'İsteğe Bağlı',
      method: 'GET',
      path: '/tasks?page=1&limit=4',
      description: 'Sayfa numarası ve kayıt limitine göre sonuçları böler.',
    },
    {
      id: 'sort-tasks',
      group: 'advanced',
      label: 'Sıralama',
      scope: 'İsteğe Bağlı',
      method: 'GET',
      path: '/tasks?sort=createdAt&order=asc',
      description: 'Görevleri oluşturulma tarihine göre sıralar.',
    },
    {
      id: 'invalid-payload',
      group: 'validation',
      label: 'Geçersiz gövde (400)',
      scope: 'İsteğe Bağlı',
      method: 'POST',
      path: '/tasks',
      description: 'Validation middleware hata listesini doğrular.',
      body: JSON.stringify(
        {
          title: 'A',
          description: '',
          priority: 'urgent',
          assignee: '',
        },
        null,
        2
      ),
    },
    {
      id: 'not-found',
      group: 'validation',
      label: 'Olmayan görev (404)',
      scope: 'Zorunlu',
      method: 'GET',
      path: '/tasks/TSK-9999',
      description: 'Bulunamayan kayıt için 404 yanıtını doğrular.',
    },
    {
      id: 'report-completed',
      group: 'reports',
      label: 'Tamamlananlar raporu',
      scope: 'İsteğe Bağlı',
      method: 'GET',
      path: '/reports/completed',
      description: 'Tamamlanan görev sayısı ve kayıtlarını döndürür.',
    },
    {
      id: 'report-pending',
      group: 'reports',
      label: 'Bekleyenler raporu',
      scope: 'İsteğe Bağlı',
      method: 'GET',
      path: '/reports/pending',
      description: 'Henüz tamamlanmayan görevleri listeler.',
    },
    {
      id: 'report-summary',
      group: 'reports',
      label: 'Genel sistem özeti',
      scope: 'İsteğe Bağlı',
      method: 'GET',
      path: '/reports/summary',
      description: 'Durum, öncelik, kişi ve proje kırılımlarını hesaplar.',
    },
  ];
}

const HTTP_METHODS: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

export function ApiTesterView({
  externalRequest,
  latestTaskId,
  onApiMutated,
  onRequestCompleted,
}: ApiTesterViewProps) {
  const [targetId, setTargetId] = useState(latestTaskId || 'TSK-101');
  const presets = useMemo(() => buildPresets(targetId), [targetId]);

  const [selectedPresetId, setSelectedPresetId] = useState<string>('list-tasks');
  const [method, setMethod] = useState<HttpMethod>('GET');
  const [urlPath, setUrlPath] = useState('/tasks');
  const [bodyText, setBodyText] = useState('');
  const [bodyError, setBodyError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [response, setResponse] = useState<LiveResponse | null>(null);
  const [responseTab, setResponseTab] = useState<'body' | 'headers'>('body');
  const [copiedType, setCopiedType] = useState<'response' | 'curl' | null>(null);
  const [mobileCatalogOpen, setMobileCatalogOpen] = useState(false);

  useEffect(() => {
    if (latestTaskId && !targetId) {
      setTargetId(latestTaskId);
    }
  }, [latestTaskId, targetId]);

  useEffect(() => {
    if (!externalRequest) return;
    setSelectedPresetId('');
    setMethod(externalRequest.method);
    setUrlPath(externalRequest.path);
    setBodyText(externalRequest.body ?? '');
    setBodyError(null);
  }, [externalRequest]);

  function selectPreset(preset: ApiPreset) {
    setSelectedPresetId(preset.id);
    setMethod(preset.method);
    setUrlPath(preset.path);
    setBodyText(preset.body ?? '');
    setBodyError(null);
    setMobileCatalogOpen(false);
  }

  function formatRequestBody() {
    if (!bodyText.trim()) return;
    try {
      const parsed = JSON.parse(bodyText);
      setBodyText(JSON.stringify(parsed, null, 2));
      setBodyError(null);
    } catch {
      setBodyError('İstek gövdesi geçerli bir JSON değil.');
    }
  }

  async function sendRequest() {
    const normalizedPath = urlPath.trim().startsWith('/') ? urlPath.trim() : `/${urlPath.trim()}`;
    const allowsBody = method === 'POST' || method === 'PUT' || method === 'PATCH';

    if (allowsBody && bodyText.trim()) {
      try {
        JSON.parse(bodyText);
        setBodyError(null);
      } catch {
        setBodyError('Göndermeden önce JSON sözdizimini düzeltin.');
        return;
      }
    }

    setSending(true);
    setBodyError(null);
    const started = performance.now();

    try {
      const res = await fetch(normalizedPath, {
        method,
        headers: allowsBody ? { 'Content-Type': 'application/json' } : undefined,
        body: allowsBody && bodyText.trim() ? bodyText : undefined,
      });

      const elapsed = Math.max(0, Math.round((performance.now() - started) * 10) / 10);
      const rawText = await res.text();
      const sizeBytes = new TextEncoder().encode(rawText).length;

      let prettyBody = rawText;
      try {
        const parsed = JSON.parse(rawText) as { data?: { id?: string } };
        prettyBody = JSON.stringify(parsed, null, 2);
        if (method === 'POST' && res.status === 201 && parsed?.data?.id) {
          setTargetId(parsed.data.id);
        }
      } catch {
        // Non-JSON response displayed verbatim
      }

      const headers: Array<[string, string]> = [];
      res.headers.forEach((value, key) => {
        headers.push([key, value]);
      });

      setResponse({
        status: res.status,
        statusText: res.statusText || '',
        durationMs: elapsed,
        sizeBytes,
        bodyText: prettyBody,
        headers,
        timestamp: new Date().toLocaleTimeString('tr-TR'),
      });

      onRequestCompleted();
      if (allowsBody || method === 'DELETE') {
        if (res.ok) {
          onApiMutated();
        }
      }
    } catch (err) {
      setBodyError(`İstek gönderilemedi: ${(err as Error).message}`);
    } finally {
      setSending(false);
    }
  }

  function buildCurlCommand(): string {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
    const normalizedPath = urlPath.trim().startsWith('/') ? urlPath.trim() : `/${urlPath.trim()}`;
    const allowsBody = (method === 'POST' || method === 'PUT' || method === 'PATCH') && bodyText.trim();
    if (!allowsBody) {
      return `curl -X ${method} "${origin}${normalizedPath}"`;
    }
    const singleLine = bodyText.replace(/'/g, `'\\''`);
    return `curl -X ${method} "${origin}${normalizedPath}" \\\n  -H "Content-Type: application/json" \\\n  -d '${singleLine}'`;
  }

  async function copyText(text: string, type: 'response' | 'curl') {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      window.setTimeout(() => setCopiedType(null), 1600);
    } catch {
      // Clipboard blocked in restricted context
    }
  }

  const allowsBody = method === 'POST' || method === 'PUT' || method === 'PATCH';
  const groups: ApiPreset['group'][] = ['crud', 'advanced', 'validation', 'reports'];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">API Testi</h1>
          <p className="mt-1 text-sm text-muted">
            Hazır bir uç nokta seçin veya kendi isteğinizi yazarak çalışan Express sunucusunu doğrudan test edin.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted">
          <label htmlFor="sample-task-id" className="whitespace-nowrap">
            Örnek <span className="font-mono">:id</span>
          </label>
          <input
            id="sample-task-id"
            type="text"
            value={targetId}
            onChange={(e) => setTargetId(e.target.value)}
            className="h-8 w-24 rounded-md border border-line bg-surface px-2.5 font-mono text-xs text-ink focus:border-brand focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start lg:gap-6">
        {/* Preset Catalog (collapsible drawer on mobile, sticky rail on desktop) */}
        <aside className="overflow-hidden rounded-lg border border-line bg-surface lg:col-span-4">
          <button
            type="button"
            onClick={() => setMobileCatalogOpen((open) => !open)}
            aria-expanded={mobileCatalogOpen}
            className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold text-ink lg:hidden"
          >
            <span>
              Hazır uç noktalar ({presets.length})
              {selectedPresetId ? (
                <span className="ml-2 font-normal text-muted">
                  · {presets.find((p) => p.id === selectedPresetId)?.label}
                </span>
              ) : null}
            </span>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-muted transition-transform ${
                mobileCatalogOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          <div className={`${mobileCatalogOpen ? 'block border-t border-line' : 'hidden'} divide-y divide-line lg:block lg:border-t-0`}>
            {groups.map((group) => (
              <div key={group} className="p-3">
                <h2 className="px-2 pb-2 pt-1 text-xs font-semibold text-muted">
                  {GROUP_LABELS[group]}
                </h2>
                <ul className="space-y-0.5">
                  {presets
                    .filter((item) => item.group === group)
                    .map((preset) => {
                      const active = selectedPresetId === preset.id;
                      return (
                        <li key={preset.id}>
                          <button
                            type="button"
                            onClick={() => selectPreset(preset)}
                            className={`flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left text-xs transition-colors ${
                              active ? 'bg-subtle text-ink' : 'text-muted hover:bg-subtle/60 hover:text-ink'
                            }`}
                          >
                            <span
                              className={`w-12 shrink-0 font-mono text-[11px] font-semibold ${METHOD_TEXT_CLASS[preset.method]}`}
                            >
                              {preset.method}
                            </span>
                            <span className="truncate font-medium">{preset.label}</span>
                          </button>
                        </li>
                      );
                    })}
                </ul>
              </div>
            ))}
          </div>
        </aside>

        {/* Request & Response Workbench */}
        <div className="space-y-5 lg:col-span-8">
          <section className="rounded-lg border border-line bg-surface p-5 space-y-4">
            <div className="flex flex-col gap-2 sm:flex-row">
              <select
                aria-label="HTTP metodu"
                value={method}
                onChange={(e) => setMethod(e.target.value as HttpMethod)}
                className={`h-10 rounded-md border border-line bg-canvas px-3 font-mono text-xs font-semibold focus:border-brand focus:outline-none sm:w-28 ${METHOD_TEXT_CLASS[method]}`}
              >
                {HTTP_METHODS.map((item) => (
                  <option key={item} value={item} className="text-ink">
                    {item}
                  </option>
                ))}
              </select>

              <input
                type="text"
                aria-label="Endpoint yolu"
                value={urlPath}
                onChange={(e) => setUrlPath(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void sendRequest();
                }}
                placeholder="/tasks"
                className="h-10 flex-1 rounded-md border border-line bg-canvas px-3 font-mono text-sm text-ink focus:border-brand focus:outline-none"
              />

              <button
                type="button"
                disabled={sending}
                onClick={() => void sendRequest()}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-brand px-5 text-sm font-medium text-brand-ink hover:bg-brand-hover disabled:opacity-60 whitespace-nowrap"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{sending ? 'Gönderiliyor...' : 'Gönder'}</span>
              </button>
            </div>

            {selectedPresetId && (
              <p className="text-xs text-muted">
                {presets.find((p) => p.id === selectedPresetId)?.description}
              </p>
            )}

            {allowsBody && (
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="api-body-input" className="text-xs font-medium text-muted">
                    İstek gövdesi (JSON)
                  </label>
                  <button
                    type="button"
                    onClick={formatRequestBody}
                    className="text-xs font-medium text-muted hover:text-ink"
                  >
                    Biçimlendir
                  </button>
                </div>
                <textarea
                  id="api-body-input"
                  rows={8}
                  spellCheck={false}
                  value={bodyText}
                  onChange={(e) => setBodyText(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-line bg-canvas p-3 font-mono text-xs leading-relaxed text-ink focus:border-brand focus:outline-none"
                />
              </div>
            )}

            {bodyError && (
              <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                {bodyError}
              </p>
            )}

            <div className="flex min-w-0 items-center justify-between gap-3 border-t border-line pt-3 text-xs text-muted">
              <span className="min-w-0 flex-1 truncate font-mono">
                {method} {urlPath}
              </span>
              <button
                type="button"
                onClick={() => void copyText(buildCurlCommand(), 'curl')}
                className="inline-flex shrink-0 items-center gap-1.5 font-medium text-muted hover:text-ink whitespace-nowrap"
              >
                {copiedType === 'curl' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-brand" />
                    <span>Kopyalandı</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>cURL kopyala</span>
                  </>
                )}
              </button>
            </div>
          </section>

          <section className="overflow-hidden rounded-lg border border-line bg-surface">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
              <div className="inline-flex rounded-lg bg-subtle p-1">
                <button
                  type="button"
                  onClick={() => setResponseTab('body')}
                  className={`rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap ${
                    responseTab === 'body' ? 'bg-surface text-ink' : 'text-muted hover:text-ink'
                  }`}
                >
                  Yanıt gövdesi
                </button>
                <button
                  type="button"
                  onClick={() => setResponseTab('headers')}
                  className={`rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap ${
                    responseTab === 'headers' ? 'bg-surface text-ink' : 'text-muted hover:text-ink'
                  }`}
                >
                  Başlıklar {response ? `(${response.headers.length})` : ''}
                </button>
              </div>

              {response && (
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs tabular-nums">
                  <span className={`font-semibold ${statusCodeTextClass(response.status)}`}>
                    {response.status} {response.statusText}
                  </span>
                  <span aria-hidden="true" className="text-faint">·</span>
                  <span className="text-muted">{response.durationMs} ms</span>
                  <span aria-hidden="true" className="text-faint">·</span>
                  <span className="text-muted">{formatBytes(response.sizeBytes)}</span>
                  <button
                    type="button"
                    onClick={() => void copyText(response.bodyText, 'response')}
                    aria-label="Yanıtı kopyala"
                    className="ml-1 inline-flex h-7 w-7 items-center justify-center rounded text-muted hover:bg-subtle hover:text-ink"
                  >
                    {copiedType === 'response' ? (
                      <Check className="h-3.5 w-3.5 text-brand" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              )}
            </div>

            {!response ? (
              <div className="px-6 py-16 text-center text-sm text-muted">
                Yanıtı görmek için <span className="font-medium text-ink">Gönder</span> düğmesine basın.
              </div>
            ) : responseTab === 'body' ? (
              <pre className="max-h-[460px] overflow-auto bg-canvas p-5 font-mono text-xs leading-relaxed text-ink">
                {response.bodyText}
              </pre>
            ) : (
              <dl className="max-h-[460px] divide-y divide-line overflow-auto text-xs">
                {response.headers.map(([key, value]) => (
                  <div key={key} className="grid grid-cols-1 gap-1 px-5 py-2.5 sm:grid-cols-3">
                    <dt className="font-mono font-medium text-muted">{key}</dt>
                    <dd className="break-all font-mono text-ink sm:col-span-2">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
