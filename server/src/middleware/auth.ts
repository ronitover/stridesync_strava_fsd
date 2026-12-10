import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { getJwtSecret } from '../utils/generateToken.js';
import { HttpError } from './errorHandler.js';

export async function protect(req: Request, res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Not authorised, please log in' });
    return;
  }

  try {
    const payload = jwt.verify(header.slice(7), getJwtSecret());
    const id = typeof payload === 'object' && typeof payload.id === 'string' ? payload.id : null;
    if (!id || !(await User.exists({ _id: id }))) {
      res.status(401).json({ message: 'Session expired, please log in again' });
      return;
    }
    req.user = { id };
    next();
  } catch {
    res.status(401).json({ message: 'Session expired, please log in again' });
  }
}

// Returns the logged-in user's id; only valid on routes behind `protect`.
export function currentUserId(req: Request): string {
  if (!req.user) throw new HttpError(401, 'Not authorised, please log in');
  return req.user.id;
}
