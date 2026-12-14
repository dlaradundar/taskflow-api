import { ArrowUpRight, Check, Download } from 'lucide-react';
import { useEffect, useState } from 'react';
import { fetchDocMarkdown } from '../api/client';
import type { HttpMethod } from '../types';
import { METHOD_TEXT_CLASS } from '../utils/format';

interface DocsViewProps {
  onOpenInTester: (method: HttpMethod, path: string, body?: string) => void;
}

type DocTab = 'api' | 'intro' | 'readme' | 'tests' | 'rubric';

interface EndpointDoc {
  method: HttpMethod;
  path: string;
  scope: 'Zorunlu' | 'İsteğe Bağlı';
  status: string;
  summary: string;
  sampleBody?: string;
}

const ENDPOINT_DOCS: EndpointDoc[] = [
  {
    method: 'POST',
    path: '/tasks',
    scope: 'Zorunlu',
    status: '201',
    summary: 'Yeni görev oluşturur. title, description, priority ve assignee zorunludur.',
    sampleBody: JSON.stringify(
      {
        title: 'API dokümantasyonunu doğrula',
        description: 'Tüm örnek gövdeler ve durum kodları Postman ile kontrol edilsin.',
        priority: 'medium',
        assignee: 'Elif',
        project: 'Dokümantasyon',
        dueDate: '2026-12-25',
      },
      null,
      2
    ),
  },
  {
    method: 'GET',
    path: '/tasks',
    scope: 'Zorunlu',
    status: '200',
    summary: 'Tüm görevleri listeler; sayfalama, filtreleme ve sıralama parametrelerini destekler.',
  },
  {
    method: 'GET',
    path: '/tasks/TSK-101',
    scope: 'Zorunlu',
    status: '200 / 404',
    summary: 'Belirli kimliğe sahip görevin tam JSON detayını döndürür.',
  },
  {
    method: 'PUT',
    path: '/tasks/TSK-101',
    scope: 'Zorunlu',
    status: '200 / 400 / 404',
    summary: 'Görevin tüm zorunlu alanlarını doğrulayarak günceller.',
    sampleBody: JSON.stringify(
      {
        title: 'Backend Express sunucu mimarisini kur',
        description: 'Katmanlı klasör yapısı doğrulandı ve teslim notlarına eklendi.',
        status: 'completed',
        priority: 'high',
        assignee: 'Musa',
        project: 'TaskFlow API',
        dueDate: '2026-12-08',
      },
      null,
      2
    ),
  },
  {
    method: 'PATCH',
    path: '/tasks/TSK-106',
    scope: 'Zorunlu',
    status: '200 / 400 / 404',
    summary: 'Yalnızca gönderilen alanları (örneğin status veya priority) günceller.',
    sampleBody: JSON.stringify({ status: 'in_progress' }, null, 2),
  },
  {
    method: 'DELETE',
    path: '/tasks/TSK-108',
    scope: 'Zorunlu',
    status: '200 / 404',
    summary: 'Belirtilen görevi yerel JSON dosyasından kalıcı olarak siler.',
  },
  {
    method: 'GET',
    path: '/tasks?status=completed',
    scope: 'İsteğe Bağlı',
    status: '200',
    summary: 'Duruma göre filtreler: pending, in_progress veya completed.',
  },
  {
    method: 'GET',
    path: '/tasks?priority=high',
    scope: 'İsteğe Bağlı',
    status: '200',
    summary: 'Önceliğe göre filtreler: low, medium veya high.',
  },
  {
    method: 'GET',
    path: '/tasks/search?keyword=backend',
    scope: 'İsteğe Bağlı',
    status: '200 / 400',
    summary: 'Başlık, açıklama, proje ve atanan kişide Türkçe uyumlu arama yapar.',
  },
  {
    method: 'GET',
    path: '/tasks/assignee/musa',
    scope: 'İsteğe Bağlı',
    status: '200',
    summary: 'Belirli ekip üyesine atanmış görevleri listeler.',
  },
  {
    method: 'GET',
    path: '/tasks?page=1&limit=4',
    scope: 'İsteğe Bağlı',
    status: '200',
    summary: 'Sonuçları sayfa numarası ve kayıt limitine göre sayfalar.',
  },
  {
    method: 'GET',
    path: '/tasks?sort=createdAt&order=asc',
    scope: 'İsteğe Bağlı',
    status: '200',
    summary: 'createdAt, updatedAt, dueDate, priority veya title alanına göre sıralar.',
  },
  {
    method: 'GET',
    path: '/reports/completed',
    scope: 'İsteğe Bağlı',
    status: '200',
    summary: 'Tamamlanan görev sayısı, oranı ve görev listesini döndürür.',
  },
  {
    method: 'GET',
    path: '/reports/pending',
    scope: 'İsteğe Bağlı',
    status: '200',
    summary: 'Bekleyen ve devam eden görevlerin sayısı ile dağılımını döndürür.',
  },
  {
    method: 'GET',
    path: '/reports/summary',
    scope: 'İsteğe Bağlı',
    status: '200',
    summary: 'Genel özet metrikleri ile durum, öncelik, kişi ve proje kırılımlarını verir.',
  },
];

const TEST_SCENARIOS = [
  {
    code: 'TC-01',
    title: 'Geçerli veriyle görev ekleme',
    endpoint: 'POST /tasks',
    expected: '201 Created döner, yeni TSK-xxx kimliği üretilir ve data/tasks.json dosyasına yazılır.',
  },
  {
    code: 'TC-02',
    title: 'Tüm görevleri listeleme',
    endpoint: 'GET /tasks',
    expected: '200 OK döner, count, total, pagination ve data dizisi gelir.',
  },
  {
    code: 'TC-03',
    title: 'Tekil görev detayı ve 404 kontrolü',
    endpoint: 'GET /tasks/TSK-101 · /tasks/TSK-9999',
    expected: 'Mevcut kayıtta 200 OK, olmayan kayıtta açıklayıcı Türkçe mesajla 404 Not Found döner.',
  },
  {
    code: 'TC-04',
    title: 'Görev güncelleme (PUT ve PATCH)',
    endpoint: 'PUT / PATCH /tasks/:id',
    expected: '200 OK döner, updatedAt güncellenir ve createdAt korunur.',
  },
  {
    code: 'TC-05',
    title: 'Görev silme',
    endpoint: 'DELETE /tasks/:id',
    expected: '200 OK ile silinen görev döner, sonraki GET isteğinde 404 alınır.',
  },
  {
    code: 'TC-06',
    title: 'Eksik/hatalı alanda Validation middleware',
    endpoint: 'POST /tasks (priority: "urgent")',
    expected: '400 Bad Request ve errors dizisinde alan bazlı Türkçe uyarılar döner.',
  },
  {
    code: 'TC-07',
    title: 'Arama, filtreleme, sıralama ve sayfalama',
    endpoint: 'GET /tasks/search?keyword=backend',
    expected: 'Yalnızca eşleşen kayıtlar sıralı ve doğru pagination üst verisiyle döner.',
  },
  {
    code: 'TC-08',
    title: 'Logger middleware kaydı',
    endpoint: 'GET /api/logs',
    expected: 'Her görev ve rapor çağrısı metot, yol, durum kodu, süre ve zaman damgasıyla görünür.',
  },
  {
    code: 'TC-09',
    title: 'Raporlama servisi tutarlılığı',
    endpoint: 'GET /reports/summary',
    expected: 'completed + inProgress + pending toplamı total görev sayısına eşit olmalıdır.',
  },
];

const RUBRIC_ITEMS = [
  { id: 'crud', label: 'CRUD İşlemleri (ekleme, listeleme, detay, güncelleme, silme)', points: 30, defaultDone: true },
  { id: 'routing', label: 'Routing Yapısı (modüler routes ve özel yol sırası)', points: 15, defaultDone: true },
  { id: 'logger', label: 'Temel Middleware — Logger (konsol ve data/logs.json)', points: 15, defaultDone: true },
  { id: 'quality', label: 'Kod Kalitesi (katmanlı klasör düzeni ve hata yönetimi)', points: 15, defaultDone: true },
  { id: 'docs', label: 'Dokümantasyon — Temel (PROJE_TANITIM.md ve README.md)', points: 15, defaultDone: true },
  { id: 'postman', label: 'Test Süreçleri — Postman ekran görüntüleri ve public GitHub reposu', points: 10, defaultDone: false },
];

const STORAGE_KEY = 'taskflow-rubric-checks';

function MarkdownPlainRenderer({ content }: { content: string }) {
  const blocks = content.split(/\n```/);

  return (
    <div className="space-y-4 text-sm leading-relaxed text-ink">
      {blocks.map((block, index) => {
        if (index % 2 === 1) {
          const newlineIndex = block.indexOf('\n');
          const code = newlineIndex === -1 ? block : block.slice(newlineIndex + 1);
          return (
            <pre
              key={index}
              className="overflow-x-auto rounded-md border border-line bg-canvas p-4 font-mono text-xs leading-relaxed text-ink"
            >
              {code.trimEnd()}
            </pre>
          );
        }

        const lines = block.split('\n');
        return (
          <div key={index} className="space-y-2">
            {lines.map((line, lineIdx) => {
              const trimmed = line.trim();
              if (!trimmed) return <div key={lineIdx} className="h-1" />;
              if (trimmed === '---') {
                return <hr key={lineIdx} className="my-4 border-line" />;
              }
              if (trimmed.startsWith('# ')) {
                return (
                  <h2 key={lineIdx} className="pt-1 text-xl font-bold text-ink">
                    {trimmed.slice(2)}
                  </h2>
                );
              }
              if (trimmed.startsWith('## ')) {
                return (
                  <h3 key={lineIdx} className="pt-3 text-base font-semibold text-ink">
                    {trimmed.slice(3)}
                  </h3>
                );
              }
              if (trimmed.startsWith('### ')) {
                return (
                  <h4 key={lineIdx} className="pt-2 text-sm font-semibold text-brand">
                    {trimmed.slice(4)}
                  </h4>
                );
              }
              if (trimmed.startsWith('> ')) {
                return (
                  <p key={lineIdx} className="rounded-md border border-line bg-canvas px-4 py-2.5 text-xs text-muted">
                    {trimmed.slice(2).replace(/\*\*/g, '')}
                  </p>
                );
              }
              if (trimmed.startsWith('- ')) {
                return (
                  <p key={lineIdx} className="pl-4 text-muted">
                    <span aria-hidden="true" className="mr-2 text-brand">·</span>
                    {trimmed.slice(2).replace(/\*\*/g, '')}
                  </p>
                );
              }
              if (trimmed.startsWith('|')) {
                if (/^\|[\s:|-]+\|$/.test(trimmed)) return null;
                const cells = trimmed
                  .slice(1, -1)
                  .split('|')
                  .map((c) => c.trim().replace(/\*\*/g, '').replace(/`/g, ''));
                return (
                  <div key={lineIdx} className="overflow-x-auto">
                    <div
                      className="grid min-w-[460px] gap-3 border-b border-line py-2 text-xs"
                      style={{ gridTemplateColumns: `repeat(${cells.length}, minmax(0, 1fr))` }}
                    >
                      {cells.map((cell, cellIdx) => (
                        <span
                          key={cellIdx}
                          className={`break-words ${cellIdx === 0 ? 'font-mono text-ink' : 'text-muted'}`}
                        >
                          {cell}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              }
              return (
                <p key={lineIdx} className="max-w-[74ch] text-muted">
                  {trimmed.replace(/\*\*/g, '')}
                </p>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

export function DocsView({ onOpenInTester }: DocsViewProps) {
  const [tab, setTab] = useState<DocTab>('api');
  const [readmeText, setReadmeText] = useState<string>('');
  const [introText, setIntroText] = useState<string>('');
  const [loadingDoc, setLoadingDoc] = useState(false);

  const [checks, setChecks] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved) as Record<string, boolean>;
    } catch {
      // ignore
    }
    return Object.fromEntries(RUBRIC_ITEMS.map((item) => [item.id, item.defaultDone]));
  });

  useEffect(() => {
    if (tab === 'readme' && !readmeText) {
      setLoadingDoc(true);
      fetchDocMarkdown('readme')
        .then(setReadmeText)
        .catch(() => setReadmeText('README.md yüklenemedi.'))
        .finally(() => setLoadingDoc(false));
    }
    if (tab === 'intro' && !introText) {
      setLoadingDoc(true);
      fetchDocMarkdown('proje-tanitim')
        .then(setIntroText)
        .catch(() => setIntroText('PROJE_TANITIM.md yüklenemedi.'))
        .finally(() => setLoadingDoc(false));
    }
  }, [tab, readmeText, introText]);

  function toggleCheck(id: string) {
    setChecks((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }

  const readyPoints = RUBRIC_ITEMS.reduce((sum, item) => sum + (checks[item.id] ? item.points : 0), 0);

  const tabs: Array<{ id: DocTab; label: string }> = [
    { id: 'api', label: 'API Referansı' },
    { id: 'intro', label: 'Proje Tanıtımı' },
    { id: 'readme', label: 'Kurulum Notu' },
    { id: 'tests', label: 'Test Senaryoları' },
    { id: 'rubric', label: 'Teslim ve Puanlama' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Dokümanlar</h1>
          <p className="mt-1 text-sm text-muted">
            Endpoint referansı, kurulum notu, proje tanıtımı ve içe aktarılabilir Postman v2.1 koleksiyonu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href="/api/docs/postman?download=1"
            download="taskflow.postman_collection.json"
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-surface px-3 text-xs font-medium text-ink hover:bg-subtle whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Postman JSON</span>
          </a>
          <a
            href="/api/docs/proje-tanitim?download=1"
            download="PROJE_TANITIM.md"
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-surface px-3 text-xs font-medium text-ink hover:bg-subtle whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Tanıtım .md</span>
          </a>
          <a
            href="/api/docs/readme?download=1"
            download="README.md"
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-surface px-3 text-xs font-medium text-ink hover:bg-subtle whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>README.md</span>
          </a>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Dokümantasyon bölümleri"
        className="inline-flex w-full overflow-x-auto rounded-lg bg-subtle p-1 sm:w-auto"
      >
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
              tab === item.id ? 'bg-surface text-ink' : 'text-muted hover:text-ink'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'api' && (
        <div className="overflow-hidden rounded-lg border border-line bg-surface">
          <ul className="divide-y divide-line md:hidden">
            {ENDPOINT_DOCS.map((doc) => (
              <li key={`m-${doc.method}-${doc.path}`} className="space-y-1.5 px-4 py-3.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className={`font-mono font-semibold ${METHOD_TEXT_CLASS[doc.method]}`}>
                    {doc.method}
                  </span>
                  <span className="text-muted">
                    {doc.scope} · <span className="font-mono tabular-nums">{doc.status}</span>
                  </span>
                </div>
                <p className="break-all font-mono text-xs text-ink">{doc.path}</p>
                <p className="text-xs leading-relaxed text-muted">{doc.summary}</p>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenInTester(doc.method, doc.path, doc.sampleBody)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-brand"
                  >
                    <span>API Testinde dene</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs text-muted">
                  <th className="w-[84px] px-4 py-3 font-medium">Metot</th>
                  <th className="w-[260px] px-4 py-3 font-medium">Uç nokta</th>
                  <th className="px-4 py-3 font-medium">Açıklama</th>
                  <th className="w-[104px] px-4 py-3 font-medium">Kapsam</th>
                  <th className="w-[96px] px-4 py-3 font-medium">Kod</th>
                  <th className="w-[88px] px-4 py-3 text-right font-medium">Dene</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {ENDPOINT_DOCS.map((doc) => (
                  <tr key={`${doc.method}-${doc.path}`} className="hover:bg-subtle/40 transition-colors">
                    <td
                      className={`px-4 py-3 font-mono text-xs font-semibold whitespace-nowrap ${METHOD_TEXT_CLASS[doc.method]}`}
                    >
                      {doc.method}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-ink whitespace-nowrap">
                      {doc.path}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">{doc.summary}</td>
                    <td
                      className={`px-4 py-3 text-xs whitespace-nowrap ${
                        doc.scope === 'Zorunlu' ? 'font-medium text-ink' : 'text-muted'
                      }`}
                    >
                      {doc.scope}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-muted whitespace-nowrap">
                      {doc.status}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onOpenInTester(doc.method, doc.path, doc.sampleBody)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline"
                      >
                        <span>Test et</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(tab === 'intro' || tab === 'readme') && (
        <article className="rounded-lg border border-line bg-surface p-6 sm:p-8">
          {loadingDoc ? (
            <div className="space-y-3">
              <div className="h-6 w-1/3 animate-pulse rounded bg-subtle" />
              <div className="h-4 w-full animate-pulse rounded bg-subtle" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-subtle" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-subtle" />
            </div>
          ) : (
            <MarkdownPlainRenderer content={tab === 'readme' ? readmeText : introText} />
          )}
        </article>
      )}

      {tab === 'tests' && (
        <div className="overflow-hidden rounded-lg border border-line bg-surface">
          <ul className="divide-y divide-line md:hidden">
            {TEST_SCENARIOS.map((row) => (
              <li key={`m-${row.code}`} className="space-y-1 px-4 py-3.5 text-xs">
                <p className="font-mono text-muted">
                  {row.code} · {row.endpoint}
                </p>
                <p className="text-sm font-medium text-ink">{row.title}</p>
                <p className="leading-relaxed text-muted">{row.expected}</p>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs text-muted">
                  <th className="w-[80px] px-4 py-3 font-medium">Kod</th>
                  <th className="w-[220px] px-4 py-3 font-medium">Senaryo</th>
                  <th className="w-[220px] px-4 py-3 font-medium">Uç nokta</th>
                  <th className="px-4 py-3 font-medium">Beklenen sonuç</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-xs">
                {TEST_SCENARIOS.map((row) => (
                  <tr key={row.code}>
                    <td className="px-4 py-3 font-mono font-medium text-muted whitespace-nowrap">
                      {row.code}
                    </td>
                    <td className="px-4 py-3 font-medium text-ink">{row.title}</td>
                    <td className="px-4 py-3 font-mono text-muted">{row.endpoint}</td>
                    <td className="px-4 py-3 text-muted">{row.expected}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'rubric' && (
        <div className="overflow-hidden rounded-lg border border-line bg-surface">
          <div className="flex flex-col gap-1 border-b border-line px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink">
                Değerlendirme kriterleri kontrol listesi
              </h2>
              <p className="text-xs text-muted">
                Yönergedeki 100 puanlık teslim tablosuna göre kişisel hazırlık durumunuz.
              </p>
            </div>
            <span className="font-mono text-lg font-semibold tabular-nums text-brand">
              {readyPoints} / 100
            </span>
          </div>

          <ul className="divide-y divide-line">
            {RUBRIC_ITEMS.map((item) => {
              const checked = Boolean(checks[item.id]);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => toggleCheck(item.id)}
                    aria-pressed={checked}
                    className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left hover:bg-subtle/40 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                          checked
                            ? 'border-brand bg-brand text-brand-ink'
                            : 'border-line-strong bg-canvas'
                        }`}
                      >
                        {checked && <Check className="h-3.5 w-3.5" />}
                      </span>
                      <span className={`text-sm ${checked ? 'text-ink' : 'text-muted'}`}>
                        {item.label}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-medium tabular-nums text-muted whitespace-nowrap">
                      {item.points} puan
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
