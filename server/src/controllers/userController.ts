import type { Request, Response } from 'express';
import { User } from '../models/User.js';
import { Activity } from '../models/Activity.js';
import { asyncHandler, HttpError } from '../middleware/errorHandler.js';
import { currentUserId } from '../middleware/auth.js';

export const toggleFollow = asyncHandler(async (req: Request, res: Response) => {
  const userId = currentUserId(req);
  const targetId = req.params.id;
  if (targetId === userId) throw new HttpError(400, "You can't follow yourself");
  if (!(await User.exists({ _id: targetId }))) throw new HttpError(404, 'Athlete not found');

  const me = await User.findById(userId).select('following').lean();
  const isFollowing = me?.following.some((id) => String(id) === targetId) ?? false;
  await User.updateOne(
    { _id: userId },
    isFollowing ? { $pull: { following: targetId } } : { $addToSet: { following: targetId } }
  );
  res.json({ following: !isFollowing });
});

export const getSuggestions = asyncHandler(async (req: Request, res: Response) => {
  const userId = currentUserId(req);
  const me = await User.findById(userId).select('following').lean();
  const users = await User.find({ _id: { $nin: [userId, ...(me?.following ?? [])] } })
    .select('name avatarColor')
    .sort({ createdAt: 1 })
    .limit(5)
    .lean();

  const counts = await Activity.aggregate<{ _id: unknown; count: number }>([
    { $match: { userId: { $in: users.map((u) => u._id) } } },
    { $group: { _id: '$userId', count: { $sum: 1 } } },
  ]);

  res.json({
    users: users.map((u) => ({
      id: String(u._id),
      name: u.name,
      avatarColor: u.avatarColor,
      activityCount: counts.find((c) => String(c._id) === String(u._id))?.count ?? 0,
    })),
  });
});
