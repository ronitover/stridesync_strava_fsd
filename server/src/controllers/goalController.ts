import type { Request, Response } from 'express';
import { Types } from 'mongoose';
import { Goal, type IGoal } from '../models/Goal.js';
import { asyncHandler, HttpError } from '../middleware/errorHandler.js';
import { currentUserId } from '../middleware/auth.js';
import { computeProgress } from '../utils/progress.js';
import { SPORT_LABELS, type GoalType } from '../types/index.js';

function toGoalDTO(g: IGoal & { _id: Types.ObjectId }) {
  return {
    id: String(g._id),
    type: g.type,
    targetKm: g.targetKm,
    active: g.active,
    createdAt: g.createdAt.toISOString(),
  };
}

async function assertNoActiveDuplicate(userId: string, type: GoalType, excludeId?: string): Promise<void> {
  const filter: Record<string, unknown> = { userId, type, active: true };
  if (excludeId) filter._id = { $ne: excludeId };
  if (await Goal.exists(filter)) {
    const label = type === 'any' ? 'any-sport' : SPORT_LABELS[type].toLowerCase();
    throw new HttpError(409, `You already have an active ${label} goal. Edit or pause it instead.`, 'type');
  }
}

export const getGoals = asyncHandler(async (req: Request, res: Response) => {
  const goals = await Goal.find({ userId: currentUserId(req) }).sort({ createdAt: 1, _id: 1 }).lean();
  res.json({ goals: goals.map(toGoalDTO) });
});

export const createGoal = asyncHandler(async (req: Request, res: Response) => {
  const userId = currentUserId(req);
  const { type, targetKm } = req.body as { type: GoalType; targetKm: number };
  await assertNoActiveDuplicate(userId, type);
  const goal = await Goal.create({ userId, type, targetKm, active: true });
  res.status(201).json({ goal: toGoalDTO(goal.toObject()) });
});

export const updateGoal = asyncHandler(async (req: Request, res: Response) => {
  const userId = currentUserId(req);
  const goal = await Goal.findById(req.params.id);
  if (!goal) throw new HttpError(404, 'Goal not found');
  if (String(goal.userId) !== userId) throw new HttpError(403, 'You can only change your own goals');

  goal.set(req.body as Partial<Pick<IGoal, 'type' | 'targetKm' | 'active'>>);
  if (goal.active) await assertNoActiveDuplicate(userId, goal.type, String(goal._id));
  await goal.save();
  res.json({ goal: toGoalDTO(goal.toObject()) });
});

export const deleteGoal = asyncHandler(async (req: Request, res: Response) => {
  const userId = currentUserId(req);
  const goal = await Goal.findById(req.params.id);
  if (!goal) throw new HttpError(404, 'Goal not found');
  if (String(goal.userId) !== userId) throw new HttpError(403, 'You can only delete your own goals');
  await goal.deleteOne();
  res.json({ message: 'Goal deleted' });
});

export const getProgress = asyncHandler(async (req: Request, res: Response) => {
  res.json(await computeProgress(currentUserId(req)));
});
