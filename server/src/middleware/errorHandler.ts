import type { Request, Response, NextFunction, RequestHandler } from 'express';
import mongoose from 'mongoose';

export class HttpError extends Error {
  status: number;
  field?: string;

  constructor(status: number, message: string, field?: string) {
    super(message);
    this.status = status;
    this.field = field;
  }
}

type AsyncRoute = (req: Request, res: Response, next: NextFunction) => Promise<unknown>;

// Forwards rejected promises to the error handler.
export function asyncHandler(fn: AsyncRoute): RequestHandler {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
}

export function notFound(req: Request, res: Response): void {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof HttpError) {
    res.status(err.status).json(err.field ? { message: err.message, field: err.field } : { message: err.message });
    return;
  }
  if (err instanceof mongoose.Error.CastError) {
    res.status(404).json({ message: 'Resource not found' });
    return;
  }
  if (err instanceof mongoose.Error.ValidationError) {
    const first = Object.values(err.errors)[0];
    res.status(400).json({ message: first?.message ?? 'Invalid data', field: first?.path });
    return;
  }
  if (typeof err === 'object' && err !== null) {
    const e = err as { code?: number; type?: string };
    if (e.code === 11000) {
      res.status(409).json({ message: 'That already exists' });
      return;
    }
    if (e.type === 'entity.parse.failed') {
      res.status(400).json({ message: 'Malformed JSON body' });
      return;
    }
  }

  console.error(err);
  const isProd = process.env.NODE_ENV === 'production';
  const message = !isProd && err instanceof Error ? err.message : 'Something went wrong';
  res.status(500).json({ message });
}
