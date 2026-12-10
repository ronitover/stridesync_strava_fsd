import { Types } from 'mongoose';
import { Activity } from '../models/Activity.js';
import type { HighlightReason, SportType } from '../types/index.js';

// Recomputes personal-best badges for one user and one sport.
// Priority when one activity wins several: longest > fastest > first.
export async function recomputeHighlights(userId: string | Types.ObjectId, type: SportType): Promise<void> {
  const activities = await Activity.find({ userId, type })
    .select('distanceKm durationMin date')
    .sort({ date: 1, _id: 1 })
    .lean();

  await Activity.updateMany({ userId, type }, { isHighlight: false, highlightReason: null });
  if (activities.length === 0) return;

  // Sorted oldest first, so strict comparisons keep the earliest on ties.
  const first = activities[0];
  let longest = activities[0];
  let fastest: (typeof activities)[number] | null = null;

  for (const a of activities) {
    if (a.distanceKm > longest.distanceKm) longest = a;
    if (a.distanceKm >= 1) {
      const pace = a.durationMin / a.distanceKm;
      if (!fastest || pace < fastest.durationMin / fastest.distanceKm) fastest = a;
    }
  }

  const reasons = new Map<string, HighlightReason>();
  reasons.set(String(first._id), 'first');
  if (fastest) reasons.set(String(fastest._id), 'fastest');
  reasons.set(String(longest._id), 'longest');

  await Activity.bulkWrite(
    [...reasons].map(([id, reason]) => ({
      updateOne: { filter: { _id: id }, update: { isHighlight: true, highlightReason: reason } },
    }))
  );
}
