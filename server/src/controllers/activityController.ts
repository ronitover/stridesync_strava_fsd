import type { Request, Response } from 'express';
import { Types } from 'mongoose';
import { Activity, type IActivity } from '../models/Activity.js';
import { asyncHandler, HttpError } from '../middleware/errorHandler.js';
import { currentUserId } from '../middleware/auth.js';
import { recomputeHighlights } from '../utils/highlight.js';
import { computeProgress, progressMessage } from '../utils/progress.js';
import { addDays, getWeekBounds } from '../utils/dates.js';
import { generateRoute, seedFromId } from '../utils/route.js';
import { removeUpload } from '../utils/uploads.js';
import type { ActivityDTO, SportType } from '../types/index.js';

interface PopulatedUser {
  _id: Types.ObjectId;
  name: string;
  avatarColor: string;
}

type PopulatedActivity = Omit<IActivity, 'userId'> & { _id: Types.ObjectId; userId: PopulatedUser };

export const USER_FIELDS = 'name avatarColor';

export function toActivityDTO(a: PopulatedActivity, viewerId: string): ActivityDTO {
  return {
    id: String(a._id),
    type: a.type,
    title: a.title,
    distanceKm: a.distanceKm,
    durationMin: a.durationMin,
    date: a.date.toISOString(),
    notes: a.notes,
    isHighlight: a.isHighlight,
    highlightReason: a.highlightReason,
    kudosCount: a.kudos.length,
    liked: a.kudos.some((id) => String(id) === viewerId),
    user: { id: String(a.userId._id), name: a.userId.name, avatarColor: a.userId.avatarColor },
    route: a.route,
    photoUrl: a.photoUrl ?? null,
  };
}

async function findPopulated(id: Types.ObjectId | string, viewerId: string): Promise<ActivityDTO> {
  const doc = await Activity.findById(id).populate<{ userId: PopulatedUser }>('userId', USER_FIELDS).lean();
  if (!doc) throw new HttpError(404, 'Activity not found');
  return toActivityDTO(doc, viewerId);
}

async function findOwned(id: string, userId: string) {
  const activity = await Activity.findById(id);
  if (!activity) throw new HttpError(404, 'Activity not found');
  if (String(activity.userId) !== userId) throw new HttpError(403, 'You can only change your own activities');
  return activity;
}

interface ActivityInput {
  type: SportType;
  distanceKm: number;
  durationMin: number;
  date: Date;
  title: string;
  notes: string;
}

export const getMyActivities = asyncHandler(async (req: Request, res: Response) => {
  const userId = currentUserId(req);
  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
  const docs = await Activity.find({ userId })
    .sort({ date: -1, _id: -1 })
    .limit(limit)
    .populate<{ userId: PopulatedUser }>('userId', USER_FIELDS)
    .lean();
  res.json({ items: docs.map((d) => toActivityDTO(d, userId)) });
});

export const getActivity = asyncHandler(async (req: Request, res: Response) => {
  const userId = currentUserId(req);
  await findOwned(req.params.id, userId);
  res.json({ activity: await findPopulated(req.params.id, userId) });
});

export const createActivity = asyncHandler(async (req: Request, res: Response) => {
  const userId = currentUserId(req);
  const input = req.body as ActivityInput;

  const id = new Types.ObjectId();
  const created = await Activity.create({
    ...input,
    _id: id,
    title: input.title || undefined,
    userId,
    route: generateRoute(seedFromId(String(id)), input.type),
  });
  await recomputeHighlights(userId, input.type);

  const goalProgress = await computeProgress(userId);
  res.status(201).json({
    activity: await findPopulated(created._id, userId),
    goalProgress,
    message: progressMessage(goalProgress, input.type, input.date),
  });
});

export const updateActivity = asyncHandler(async (req: Request, res: Response) => {
  const userId = currentUserId(req);
  const input = req.body as ActivityInput;
  const activity = await findOwned(req.params.id, userId);
  const originalType = activity.type;

  activity.set({ ...input, title: input.title || undefined });
  await activity.save();

  await recomputeHighlights(userId, originalType);
  if (input.type !== originalType) await recomputeHighlights(userId, input.type);

  const goalProgress = await computeProgress(userId);
  res.json({
    activity: await findPopulated(activity._id, userId),
    goalProgress,
    message: progressMessage(goalProgress, input.type, input.date),
  });
});

export const deleteActivity = asyncHandler(async (req: Request, res: Response) => {
  const userId = currentUserId(req);
  const activity = await findOwned(req.params.id, userId);
  await activity.deleteOne();
  removeUpload(activity.photoUrl);
  await recomputeHighlights(userId, activity.type);
  res.json({ goalProgress: await computeProgress(userId) });
});

// Ownership is checked before multer writes anything to disk.
export const requireOwner = asyncHandler(async (req: Request, _res: Response, next) => {
  await findOwned(req.params.id, currentUserId(req));
  next();
});

export const setPhoto = asyncHandler(async (req: Request, res: Response) => {
  const userId = currentUserId(req);
  if (!req.file) throw new HttpError(400, 'Choose a photo to upload', 'photo');
  const activity = await findOwned(req.params.id, userId);
  removeUpload(activity.photoUrl);
  activity.photoUrl = `/uploads/${req.file.filename}`;
  await activity.save();
  res.json({ photoUrl: activity.photoUrl });
});

export const toggleKudos = asyncHandler(async (req: Request, res: Response) => {
  const userId = currentUserId(req);
  const activity = await Activity.findById(req.params.id).select('userId kudos').lean();
  if (!activity) throw new HttpError(404, 'Activity not found');
  if (String(activity.userId) === userId) throw new HttpError(400, "You can't give kudos to your own activity");

  const alreadyLiked = activity.kudos.some((id) => String(id) === userId);
  const update = alreadyLiked ? { $pull: { kudos: userId } } : { $addToSet: { kudos: userId } };
  const updated = await Activity.findByIdAndUpdate(req.params.id, update, { new: true }).select('kudos').lean();

  res.json({ count: updated?.kudos.length ?? 0, liked: !alreadyLiked });
});

interface WeekTotals {
  km: number;
  minutes: number;
  count: number;
}

export const getWeekStats = asyncHandler(async (req: Request, res: Response) => {
  const userId = currentUserId(req);
  const { start, end } = getWeekBounds();
  const lastStart = addDays(start, -7);
  const userObjectId = new Types.ObjectId(userId);

  const [weeks, days, totalActivities] = await Promise.all([
    Activity.aggregate<{ _id: 'this' | 'last'; km: number; minutes: number; count: number }>([
      { $match: { userId: userObjectId, date: { $gte: lastStart, $lt: end } } },
      {
        $group: {
          _id: { $cond: [{ $gte: ['$date', start] }, 'this', 'last'] },
          km: { $sum: '$distanceKm' },
          minutes: { $sum: '$durationMin' },
          count: { $sum: 1 },
        },
      },
    ]),
    Activity.aggregate<{ _id: Date; km: number; count: number }>([
      { $match: { userId: userObjectId, date: { $gte: start, $lt: end } } },
      {
        $group: {
          _id: { $dateTrunc: { date: '$date', unit: 'day', timezone: process.env.TZ } },
          km: { $sum: '$distanceKm' },
          count: { $sum: 1 },
        },
      },
    ]),
    Activity.countDocuments({ userId }),
  ]);

  const pick = (key: 'this' | 'last'): WeekTotals => {
    const w = weeks.find((x) => x._id === key);
    return { km: Math.round((w?.km ?? 0) * 10) / 10, minutes: w?.minutes ?? 0, count: w?.count ?? 0 };
  };

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(start, i);
    const match = days.find((d) => d._id.getTime() === day.getTime());
    return { date: day.toISOString(), km: Math.round((match?.km ?? 0) * 10) / 10, count: match?.count ?? 0 };
  });

  res.json({ thisWeek: pick('this'), lastWeek: pick('last'), days: weekDays, totalActivities });
});
