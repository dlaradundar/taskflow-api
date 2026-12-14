import type { NextFunction, Request, Response } from 'express';
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  type TaskPriority,
  type TaskStatus,
  type ValidationErrorItem,
} from '../types.ts';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_REGEX.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
}

/**
 * İsteğe Bağlı 02 — Validation Middleware
 * title, description, priority ve assignee alanlarını (ek olarak status, project, dueDate)
 * doğrular; eksik veya geçersiz veri durumunda 400 Bad Request döndürür.
 */
export function validateTask(mode: 'full' | 'partial') {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!isPlainObject(req.body)) {
      res.status(400).json({
        success: false,
        message: 'Geçersiz istek gövdesi. JSON nesnesi gönderilmelidir.',
        errors: [{ field: 'body', message: 'İstek gövdesi geçerli bir JSON nesnesi olmalıdır.' }],
      });
      return;
    }

    const body = req.body;
    const errors: ValidationErrorItem[] = [];
    const allowedKeys = ['title', 'description', 'priority', 'assignee', 'status', 'project', 'dueDate'];

    if (mode === 'partial') {
      const providedKeys = allowedKeys.filter((key) => Object.prototype.hasOwnProperty.call(body, key));
      if (providedKeys.length === 0) {
        res.status(400).json({
          success: false,
          message: 'Güncelleme için en az bir geçerli alan gönderilmelidir.',
          errors: [
            {
              field: 'body',
              message: `Şu alanlardan en az biri gönderilmelidir: ${allowedKeys.join(', ')}.`,
            },
          ],
        });
        return;
      }
    }

    const checkTitle = mode === 'full' || Object.prototype.hasOwnProperty.call(body, 'title');
    if (checkTitle) {
      if (typeof body.title !== 'string' || body.title.trim().length === 0) {
        errors.push({ field: 'title', message: 'Görev başlığı (title) zorunludur ve metin olmalıdır.' });
      } else if (body.title.trim().length < 3 || body.title.trim().length > 140) {
        errors.push({ field: 'title', message: 'Görev başlığı 3 ile 140 karakter arasında olmalıdır.' });
      }
    }

    const checkDescription = mode === 'full' || Object.prototype.hasOwnProperty.call(body, 'description');
    if (checkDescription) {
      if (typeof body.description !== 'string' || body.description.trim().length === 0) {
        errors.push({ field: 'description', message: 'Görev açıklaması (description) zorunludur ve metin olmalıdır.' });
      } else if (body.description.trim().length < 5 || body.description.trim().length > 2000) {
        errors.push({ field: 'description', message: 'Görev açıklaması 5 ile 2000 karakter arasında olmalıdır.' });
      }
    }

    const checkPriority = mode === 'full' || Object.prototype.hasOwnProperty.call(body, 'priority');
    if (checkPriority) {
      if (typeof body.priority !== 'string' || !TASK_PRIORITIES.includes(body.priority.trim().toLowerCase() as TaskPriority)) {
        errors.push({
          field: 'priority',
          message: 'Öncelik (priority) yalnızca "low", "medium" veya "high" değerlerinden biri olabilir.',
        });
      }
    }

    const checkAssignee = mode === 'full' || Object.prototype.hasOwnProperty.call(body, 'assignee');
    if (checkAssignee) {
      if (typeof body.assignee !== 'string' || body.assignee.trim().length === 0) {
        errors.push({ field: 'assignee', message: 'Atanan kişi (assignee) zorunludur ve metin olmalıdır.' });
      } else if (body.assignee.trim().length < 2 || body.assignee.trim().length > 80) {
        errors.push({ field: 'assignee', message: 'Atanan kişi adı 2 ile 80 karakter arasında olmalıdır.' });
      }
    }

    if (Object.prototype.hasOwnProperty.call(body, 'status') && body.status !== undefined) {
      if (typeof body.status !== 'string' || !TASK_STATUSES.includes(body.status.trim().toLowerCase() as TaskStatus)) {
        errors.push({
          field: 'status',
          message: 'Durum (status) yalnızca "pending", "in_progress" veya "completed" olabilir.',
        });
      }
    }

    if (Object.prototype.hasOwnProperty.call(body, 'project') && body.project !== undefined && body.project !== null) {
      if (typeof body.project !== 'string') {
        errors.push({ field: 'project', message: 'Proje adı (project) metin olmalıdır.' });
      } else if (body.project.trim().length > 80) {
        errors.push({ field: 'project', message: 'Proje adı en fazla 80 karakter olabilir.' });
      }
    }

    if (Object.prototype.hasOwnProperty.call(body, 'dueDate') && body.dueDate !== undefined && body.dueDate !== null && body.dueDate !== '') {
      if (typeof body.dueDate !== 'string' || !isValidIsoDate(body.dueDate.trim())) {
        errors.push({ field: 'dueDate', message: 'Teslim tarihi (dueDate) YYYY-AA-GG biçiminde geçerli bir tarih olmalıdır.' });
      }
    }

    if (errors.length > 0) {
      res.status(400).json({
        success: false,
        message: 'Doğrulama hatası: Lütfen eksik veya geçersiz alanları düzeltin.',
        errors,
      });
      return;
    }

    next();
  };
}
