import fs from 'node:fs';
import path from 'node:path';

// Photos are stored on disk under server/uploads and served at /uploads. The folder is created
// on start if missing (e.g. a fresh Render instance; its disk is wiped on every redeploy).
export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Demo photos committed with the repo, served read-only at /uploads/seed.
export const SEED_PHOTOS_DIR = path.resolve(process.cwd(), 'seed/photos');
export const SEED_PHOTO_PREFIX = '/uploads/seed/';

export function removeUpload(photoUrl: string | null | undefined): void {
  if (!photoUrl?.startsWith('/uploads/') || photoUrl.startsWith(SEED_PHOTO_PREFIX)) return;
  const file = path.join(UPLOADS_DIR, path.basename(photoUrl));
  fs.rm(file, { force: true }, () => undefined);
}
