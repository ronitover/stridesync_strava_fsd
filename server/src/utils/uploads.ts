import fs from 'node:fs';
import path from 'node:path';

// Photos are stored on disk under server/uploads and served at /uploads.
export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export function removeUpload(photoUrl: string | null | undefined): void {
  if (!photoUrl?.startsWith('/uploads/')) return;
  const file = path.join(UPLOADS_DIR, path.basename(photoUrl));
  fs.rm(file, { force: true }, () => undefined);
}
