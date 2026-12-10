import './config/env.js';
import express from 'express';
import cors from 'cors';
import { connectDB } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import activityRoutes from './routes/activityRoutes.js';
import feedRoutes from './routes/feedRoutes.js';
import goalRoutes from './routes/goalRoutes.js';
import statsRoutes from './routes/statsRoutes.js';
import userRoutes from './routes/userRoutes.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { UPLOADS_DIR, SEED_PHOTOS_DIR } from './utils/uploads.js';

const app = express();

// CLIENT_URL is a comma-separated list, e.g. "https://stridesync.vercel.app,http://localhost:5173".
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Requests without an Origin header (curl, health checks, same-origin) are allowed.
      callback(null, !origin || allowedOrigins.includes(origin));
    },
  })
);
app.use(express.json({ limit: '100kb' }));

// Demo photos ship with the repo, so they survive redeploys and seeding from another machine.
app.use('/uploads/seed', express.static(SEED_PHOTOS_DIR, { maxAge: '7d' }));
app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '7d' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/activities', activityRoutes);
app.use('/api/feed', feedRoutes);
app.use('/api/goals', goalRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/users', userRoutes);

app.use('/api', notFound);
app.use(errorHandler);

const PORT = Number(process.env.PORT) || 5050;
const HOST = '0.0.0.0';

connectDB()
  .then(() => {
    app.listen(PORT, HOST, () => console.log(`API listening on http://${HOST}:${PORT}`));
  })
  .catch((err: unknown) => {
    console.error('Failed to start server:', err instanceof Error ? err.message : err);
    process.exit(1);
  });
