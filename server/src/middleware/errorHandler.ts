import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import multer from 'multer';

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      error: 'Validation failed.',
      details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
    return;
  }
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({
        success: false,
        error: 'Image file exceeds the 8 MB upload limit.',
      });
      return;
    }
    res.status(400).json({
      success: false,
      error: `Upload error: ${err.message}`,
    });
    return;
  }
  if (err instanceof Error && err.message.startsWith('INVALID_FILE_TYPE')) {
    res.status(400).json({
      success: false,
      error: 'Only JPG, JPEG, PNG, and WebP images are supported.',
    });
    return;
  }
  console.error('[Server Error]', err instanceof Error ? err.message : 'Unknown error');
  res.status(500).json({
    success: false,
    error: 'An unexpected server error occurred. Please try again.',
  });
}
