import type { Request, Response, NextFunction } from 'express';
import path from 'node:path';
import multer from 'multer';
import { UPLOADS_DIR } from '../utils/uploads.js';
import { HttpError } from './errorHandler.js';

const EXTENSIONS: Record<string, string> = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

const storage = multer.diskStorage({
  destination: UPLOADS_DIR,
  filename: (req, file, cb) => cb(null, `${path.basename(req.params.id)}-${Date.now()}${EXTENSIONS[file.mimetype]}`),
});

const single = multer({
  storage,
  limits: { fileSize: MAX_PHOTO_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype in EXTENSIONS) cb(null, true);
    else cb(new HttpError(400, 'Photo must be a JPG, PNG or WebP image', 'photo'));
  },
}).single('photo');

// Wraps multer so its errors become friendly 400s.
export function uploadPhoto(req: Request, res: Response, next: NextFunction): void {
  single(req, res, (err: unknown) => {
    if (err instanceof multer.MulterError) {
      next(new HttpError(400, err.code === 'LIMIT_FILE_SIZE' ? 'Photo must be 5 MB or smaller' : err.message, 'photo'));
      return;
    }
    next(err);
  });
}
