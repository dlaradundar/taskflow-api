import type { NextFunction, Request, Response } from 'express';

interface BodyParserError extends SyntaxError {
  status?: number;
  type?: string;
}

export function errorHandler(err: unknown, _req: Request, res: Response, next: NextFunction): void {
  if (res.headersSent) {
    next(err);
    return;
  }

  const bodyErr = err as BodyParserError;
  if (bodyErr instanceof SyntaxError && bodyErr.status === 400) {
    res.status(400).json({
      success: false,
      message: 'Geçersiz JSON biçimi gönderildi. Lütfen istek gövdesini kontrol edin.',
    });
    return;
  }

  if (bodyErr?.type === 'entity.too.large') {
    res.status(413).json({
      success: false,
      message: 'İstek gövdesi izin verilen boyut sınırını (100 KB) aşıyor.',
    });
    return;
  }

  console.error('Beklenmeyen sunucu hatası:', err);
  res.status(500).json({
    success: false,
    message: 'Sunucu tarafında beklenmeyen bir hata oluştu.',
  });
}
