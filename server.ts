import fs from 'node:fs/promises';
import path from 'node:path';
import express from 'express';
import { errorHandler } from './server/middlewares/errorHandler.ts';
import { requestLogger } from './server/middlewares/logger.ts';
import reportRouter from './server/routes/reportRoutes.ts';
import taskRouter from './server/routes/taskRoutes.ts';
import { clearLogs, initializeStore, readLogs } from './server/services/jsonStore.ts';

const ROOT_DIR = path.resolve(process.cwd());
const PORT = Number.parseInt(process.env.PORT ?? '3000', 10) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const DOWNLOADABLE_DOCS: Record<string, { file: string; downloadName: string; contentType: string }> = {
  readme: {
    file: 'README.md',
    downloadName: 'README.md',
    contentType: 'text/markdown; charset=utf-8',
  },
  'proje-tanitim': {
    file: 'PROJE_TANITIM.md',
    downloadName: 'PROJE_TANITIM.md',
    contentType: 'text/markdown; charset=utf-8',
  },
  postman: {
    file: 'taskflow.postman_collection.json',
    downloadName: 'taskflow.postman_collection.json',
    contentType: 'application/json; charset=utf-8',
  },
};

async function startServer(): Promise<void> {
  await initializeStore();

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  // Sağlık kontrolü
  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      success: true,
      service: 'TASKFLOW REST API',
      timestamp: new Date().toISOString(),
    });
  });

  // Zorunlu Logger middleware tüm görev ve rapor uç noktalarını kaydeder
  app.use(['/tasks', '/api/tasks', '/reports', '/api/reports'], requestLogger);

  // Hem PDF yönergesindeki birebir yollar hem /api/* takma adları
  app.use('/tasks', taskRouter);
  app.use('/api/tasks', taskRouter);
  app.use('/reports', reportRouter);
  app.use('/api/reports', reportRouter);

  // Logger middleware kayıtlarını inceleme ve temizleme uç noktaları
  app.get('/api/logs', async (req, res) => {
    const methodFilter = typeof req.query.method === 'string' ? req.query.method.trim().toUpperCase() : '';
    const logs = await readLogs();
    const filtered = methodFilter ? logs.filter((entry) => entry.method === methodFilter) : logs;
    res.status(200).json({
      success: true,
      count: filtered.length,
      total: logs.length,
      data: filtered,
    });
  });

  app.delete('/api/logs', async (_req, res) => {
    await clearLogs();
    res.status(200).json({
      success: true,
      message: 'Tüm istek logları temizlendi.',
    });
  });

  // Hazır teslim dokümanlarını güvenli izin listesiyle okuma / indirme
  app.get('/api/docs/:slug', async (req, res) => {
    const entry = DOWNLOADABLE_DOCS[req.params.slug];
    if (!entry) {
      res.status(404).json({
        success: false,
        message: 'İstenen doküman bulunamadı.',
      });
      return;
    }

    const resolvedPath = path.resolve(ROOT_DIR, entry.file);
    if (!resolvedPath.startsWith(ROOT_DIR + path.sep)) {
      res.status(400).json({
        success: false,
        message: 'Geçersiz doküman yolu.',
      });
      return;
    }

    try {
      const content = await fs.readFile(resolvedPath, 'utf8');
      res.setHeader('Content-Type', entry.contentType);
      if (req.query.download === '1') {
        res.setHeader('Content-Disposition', `attachment; filename="${entry.downloadName}"`);
      }
      res.status(200).send(content);
    } catch {
      res.status(404).json({
        success: false,
        message: 'Doküman dosyası henüz oluşturulamadı.',
      });
    }
  });

  // API 404 yanıtı
  app.use(['/api', '/tasks', '/reports'], (req, res) => {
    res.status(404).json({
      success: false,
      message: `${req.method} ${req.originalUrl} uç noktası bulunamadı.`,
    });
  });

  // Merkezi JSON hata yakalayıcı
  app.use(errorHandler);

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TASKFLOW sunucusu http://localhost:${PORT} adresinde çalışıyor.`);
  });
}

startServer().catch((err) => {
  console.error('TASKFLOW sunucusu başlatılamadı:', err);
  process.exit(1);
});
