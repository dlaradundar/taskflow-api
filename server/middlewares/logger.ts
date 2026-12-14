import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { appendLog } from '../services/jsonStore.ts';

/**
 * Zorunlu Temel Middleware — Logger
 * Tüm görev ve rapor API isteklerini (metot, endpoint, durum kodu, süre, zaman damgası)
 * hem sunucu konsoluna hem yerel data/logs.json dosyasına kaydeder.
 */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const startedAt = performance.now();
  const timestamp = new Date().toISOString();
  const method = req.method;
  const endpoint = req.originalUrl;

  res.on('finish', () => {
    const durationMs = Math.max(0, Math.round((performance.now() - startedAt) * 10) / 10);
    const statusCode = res.statusCode;

    console.log(`[${timestamp}] ${method} ${endpoint} -> ${statusCode} (${durationMs}ms)`);

    void appendLog({
      id: crypto.randomUUID(),
      method,
      endpoint,
      statusCode,
      durationMs,
      timestamp,
    }).catch((err) => {
      console.error('Log dosyasına yazılırken hata oluştu:', err);
    });
  });

  next();
}
