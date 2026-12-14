import fs from 'node:fs/promises';
import path from 'node:path';
import type { RequestLog, Task } from '../types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const MAX_LOG_ENTRIES = 500;

const writeQueues = new Map<string, Promise<unknown>>();

function resolveSafeDataPath(filename: 'tasks.json' | 'logs.json'): string {
  const resolved = path.resolve(DATA_DIR, filename);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Geçersiz veri dosyası yolu.');
  }
  return resolved;
}

const SEED_TASKS: Task[] = [
  {
    id: 'TSK-101',
    title: 'Backend Express sunucu mimarisini kur',
    description: 'Node.js ve Express.js ile katmanlı klasör yapısı (routes, controllers, middlewares, services) oluşturulsun ve temel yönlendirme yapılandırılsın.',
    status: 'completed',
    priority: 'high',
    assignee: 'Musa',
    project: 'TaskFlow API',
    dueDate: '2026-12-08',
    createdAt: '2026-12-01T09:15:00.000Z',
    updatedAt: '2026-12-03T14:20:00.000Z',
  },
  {
    id: 'TSK-102',
    title: 'Görev CRUD uç noktalarını tamamla',
    description: 'POST /tasks, GET /tasks, GET /tasks/:id, PUT /tasks/:id, PATCH /tasks/:id ve DELETE /tasks/:id işlemleri yerel JSON dosyasıyla çalışacak şekilde geliştirilsin.',
    status: 'completed',
    priority: 'high',
    assignee: 'Musa',
    project: 'TaskFlow API',
    dueDate: '2026-12-10',
    createdAt: '2026-12-02T10:30:00.000Z',
    updatedAt: '2026-12-05T16:45:00.000Z',
  },
  {
    id: 'TSK-103',
    title: 'İstek Logger middleware katmanını yaz',
    description: 'Her API çağrısının HTTP metodu, endpoint adresi, durum kodu, yanıt süresi ve zaman damgası hem konsola hem logs.json dosyasına kaydedilsin.',
    status: 'completed',
    priority: 'medium',
    assignee: 'Zeynep',
    project: 'Altyapı',
    dueDate: '2026-12-11',
    createdAt: '2026-12-03T11:00:00.000Z',
    updatedAt: '2026-12-06T09:50:00.000Z',
  },
  {
    id: 'TSK-104',
    title: 'Validation middleware hata mesajlarını standardize et',
    description: 'title, description, priority ve assignee alanları eksik veya geçersiz gönderildiğinde açıklayıcı Türkçe alan mesajlarıyla 400 Bad Request döndürülsün.',
    status: 'in_progress',
    priority: 'high',
    assignee: 'Elif',
    project: 'TaskFlow API',
    dueDate: '2026-12-14',
    createdAt: '2026-12-05T08:40:00.000Z',
    updatedAt: '2026-12-09T13:10:00.000Z',
  },
  {
    id: 'TSK-105',
    title: 'Backend arama ve sayfalama sorgularını test et',
    description: 'GET /tasks/search?keyword=backend, durum ve öncelik filtreleri, sıralama ve page/limit sayfalama parametreleri uçtan uca doğrulansın.',
    status: 'in_progress',
    priority: 'medium',
    assignee: 'Musa',
    project: 'Kalite Güvence',
    dueDate: '2026-12-15',
    createdAt: '2026-12-06T12:15:00.000Z',
    updatedAt: '2026-12-10T10:05:00.000Z',
  },
  {
    id: 'TSK-106',
    title: 'Raporlama servisi özet endpointlerini hazırla',
    description: 'GET /reports/completed, GET /reports/pending ve GET /reports/summary servisleri üzerinden durum, öncelik ve kişi dağılım istatistikleri üretilsin.',
    status: 'pending',
    priority: 'medium',
    assignee: 'Kerem',
    project: 'Raporlama',
    dueDate: '2026-12-16',
    createdAt: '2026-12-07T15:00:00.000Z',
    updatedAt: '2026-12-07T15:00:00.000Z',
  },
  {
    id: 'TSK-107',
    title: 'Postman test koleksiyonunu ve ekran görüntülerini ekle',
    description: 'Tüm temel CRUD ve isteğe bağlı sorgu uç noktaları için örnek istek koleksiyonu dışa aktarılsın ve teslim deposuna eklensin.',
    status: 'pending',
    priority: 'high',
    assignee: 'Zeynep',
    project: 'Kalite Güvence',
    dueDate: '2026-12-18',
    createdAt: '2026-12-08T09:20:00.000Z',
    updatedAt: '2026-12-08T09:20:00.000Z',
  },
  {
    id: 'TSK-108',
    title: 'Kurulum notu ve proje tanıtım dokümanını düzenle',
    description: 'README.md içine kurulum adımları, endpoint listesi ve örnek JSON yanıtları; PROJE_TANITIM.md içine amaç ve senaryo özeti yazılsın.',
    status: 'pending',
    priority: 'low',
    assignee: 'Elif',
    project: 'Dokümantasyon',
    dueDate: '2026-12-20',
    createdAt: '2026-12-09T11:45:00.000Z',
    updatedAt: '2026-12-09T11:45:00.000Z',
  },
];

async function ensureDataDir(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

async function atomicWriteJson(filePath: string, data: unknown): Promise<void> {
  await ensureDataDir();
  const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  const serialized = JSON.stringify(data, null, 2) + '\n';
  await fs.writeFile(tempPath, serialized, 'utf8');
  await fs.rename(tempPath, filePath);
}

function enqueue<T>(key: string, work: () => Promise<T>): Promise<T> {
  const previous = writeQueues.get(key) ?? Promise.resolve();
  const next = previous.then(work, work);
  writeQueues.set(
    key,
    next.catch(() => undefined)
  );
  return next;
}

async function readOrInit<T>(filename: 'tasks.json' | 'logs.json', fallback: T): Promise<T> {
  const filePath = resolveSafeDataPath(filename);
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw) as T;
    if (Array.isArray(fallback) && !Array.isArray(parsed)) {
      await atomicWriteJson(filePath, fallback);
      return structuredClone(fallback);
    }
    return parsed;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === 'ENOENT' || err instanceof SyntaxError) {
      await atomicWriteJson(filePath, fallback);
      return structuredClone(fallback);
    }
    throw err;
  }
}

export async function initializeStore(): Promise<void> {
  await ensureDataDir();
  await readOrInit<Task[]>('tasks.json', SEED_TASKS);
  await readOrInit<RequestLog[]>('logs.json', []);
}

export async function readTasks(): Promise<Task[]> {
  return readOrInit<Task[]>('tasks.json', SEED_TASKS);
}

export async function mutateTasks<T>(mutator: (tasks: Task[]) => { tasks: Task[]; result: T }): Promise<T> {
  const filePath = resolveSafeDataPath('tasks.json');
  return enqueue('tasks.json', async () => {
    const current = await readOrInit<Task[]>('tasks.json', SEED_TASKS);
    const { tasks: updated, result } = mutator(current);
    await atomicWriteJson(filePath, updated);
    return result;
  });
}

export function generateNextTaskId(tasks: Task[]): string {
  let maxNumber = 100;
  for (const task of tasks) {
    const match = /^TSK-(\d+)$/i.exec(task.id);
    if (match) {
      const value = Number.parseInt(match[1], 10);
      if (Number.isFinite(value) && value > maxNumber) {
        maxNumber = value;
      }
    }
  }
  return `TSK-${maxNumber + 1}`;
}

export async function readLogs(): Promise<RequestLog[]> {
  return readOrInit<RequestLog[]>('logs.json', []);
}

export async function appendLog(entry: RequestLog): Promise<void> {
  const filePath = resolveSafeDataPath('logs.json');
  await enqueue('logs.json', async () => {
    const current = await readOrInit<RequestLog[]>('logs.json', []);
    const updated = [entry, ...current].slice(0, MAX_LOG_ENTRIES);
    await atomicWriteJson(filePath, updated);
  });
}

export async function clearLogs(): Promise<void> {
  const filePath = resolveSafeDataPath('logs.json');
  await enqueue('logs.json', async () => {
    await atomicWriteJson(filePath, []);
  });
}
