import type { Request, Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import { SPORTS, GOAL_TYPES, type SportType, type GoalType } from '../types/index.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CLOCK_SKEW_MS = 5 * 60 * 1000;

function fail(res: Response, message: string, field: string): void {
  res.status(400).json({ message, field });
}

function toNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export function validateObjectId(req: Request, res: Response, next: NextFunction): void {
  if (!Types.ObjectId.isValid(req.params.id)) {
    res.status(404).json({ message: 'Resource not found' });
    return;
  }
  next();
}

export function validateRegister(req: Request, res: Response, next: NextFunction): void {
  const { name, email, password } = req.body as Record<string, unknown>;
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 40) {
    return fail(res, 'Name must be 2 to 40 characters', 'name');
  }
  if (typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
    return fail(res, 'Enter a valid email address', 'email');
  }
  if (typeof password !== 'string' || password.length < 6) {
    return fail(res, 'Password must be at least 6 characters', 'password');
  }
  req.body = { name: name.trim(), email: email.trim().toLowerCase(), password };
  next();
}

export function validateLogin(req: Request, res: Response, next: NextFunction): void {
  const { email, password } = req.body as Record<string, unknown>;
  if (typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
    return fail(res, 'Enter a valid email address', 'email');
  }
  if (typeof password !== 'string' || password.length === 0) {
    return fail(res, 'Password is required', 'password');
  }
  req.body = { email: email.trim().toLowerCase(), password };
  next();
}

export function validateActivity(req: Request, res: Response, next: NextFunction): void {
  const body = req.body as Record<string, unknown>;

  if (typeof body.type !== 'string' || !SPORTS.includes(body.type as SportType)) {
    return fail(res, 'Choose a sport', 'type');
  }
  const distanceKm = toNumber(body.distanceKm);
  if (distanceKm === null || distanceKm < 0.1 || distanceKm > 500) {
    return fail(res, 'Distance must be between 0.1 and 500 km', 'distanceKm');
  }
  const durationMin = toNumber(body.durationMin);
  if (durationMin === null || durationMin < 1 || durationMin > 1440) {
    return fail(res, 'Duration must be between 1 minute and 24 hours', 'durationMin');
  }
  const date = typeof body.date === 'string' || typeof body.date === 'number' ? new Date(body.date) : null;
  if (!date || Number.isNaN(date.getTime())) {
    return fail(res, 'Enter a valid date', 'date');
  }
  if (date.getTime() > Date.now() + CLOCK_SKEW_MS) {
    return fail(res, 'Activity date cannot be in the future', 'date');
  }
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (title.length > 80) return fail(res, 'Title must be 80 characters or fewer', 'title');
  const notes = typeof body.notes === 'string' ? body.notes.trim() : '';
  if (notes.length > 280) return fail(res, 'Notes must be 280 characters or fewer', 'notes');

  req.body = {
    type: body.type,
    distanceKm: Math.round(distanceKm * 100) / 100,
    durationMin: Math.round(durationMin),
    date,
    title,
    notes,
  };
  next();
}

// `partial` allows updates that only change some fields (e.g. pausing a goal).
export function validateGoal(partial: boolean) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const body = req.body as Record<string, unknown>;
    const clean: { type?: GoalType; targetKm?: number; active?: boolean } = {};

    if (body.type !== undefined || !partial) {
      if (typeof body.type !== 'string' || !GOAL_TYPES.includes(body.type as GoalType)) {
        return fail(res, 'Choose a sport for this goal', 'type');
      }
      clean.type = body.type as GoalType;
    }
    if (body.targetKm !== undefined || !partial) {
      const targetKm = toNumber(body.targetKm);
      if (targetKm === null || targetKm < 1 || targetKm > 1000) {
        return fail(res, 'Target must be between 1 and 1000 km', 'targetKm');
      }
      clean.targetKm = Math.round(targetKm * 10) / 10;
    }
    if (body.active !== undefined) {
      if (typeof body.active !== 'boolean') return fail(res, 'Active must be true or false', 'active');
      clean.active = body.active;
    }
    if (partial && Object.keys(clean).length === 0) {
      return fail(res, 'Nothing to update', 'type');
    }
    req.body = clean;
    next();
  };
}
