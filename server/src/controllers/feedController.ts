import type { Request, Response } from 'express';
import type { FilterQuery } from 'mongoose';
import { Activity, type IActivity } from '../models/Activity.js';
import { User } from '../models/User.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { currentUserId } from '../middleware/auth.js';
import { toActivityDTO, USER_FIELDS } from './activityController.js';
import { SPORTS, type SportType } from '../types/index.js';

export const getFeed = asyncHandler(async (req: Request, res: Response) => {
  const userId = currentUserId(req);
  const { scope, type, highlights, minKm } = req.query;
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);

  const filter: FilterQuery<IActivity> = {};

  if (scope !== 'all') {
    const me = await User.findById(userId).select('following').lean();
    filter.userId = { $in: [userId, ...(me?.following ?? [])] };
  }
  if (typeof type === 'string' && SPORTS.includes(type as SportType)) filter.type = type;
  if (highlights === 'true' || highlights === '1') filter.isHighlight = true;
  const min = Number(minKm);
  if (Number.isFinite(min) && min > 0) filter.distanceKm = { $gte: min };

  const [docs, total] = await Promise.all([
    Activity.find(filter)
      .sort({ date: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit + 1)
      .populate<{ userId: { _id: IActivity['userId']; name: string; avatarColor: string } }>('userId', USER_FIELDS)
      .lean(),
    Activity.countDocuments(filter),
  ]);

  res.json({
    items: docs.slice(0, limit).map((d) => toActivityDTO(d, userId)),
    page,
    hasMore: docs.length > limit,
    total,
  });
});
