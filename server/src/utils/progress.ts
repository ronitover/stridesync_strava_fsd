import { Types } from 'mongoose';
import { Activity } from '../models/Activity.js';
import { Goal } from '../models/Goal.js';
import { addDays, daysElapsed, daysLeft, getWeekBounds } from './dates.js';
import type { GoalProgress, ProgressResponse, SportType } from '../types/index.js';

const HISTORY_WEEKS = 8;
const STREAK_WEEKS = 26;

const round1 = (n: number): number => Math.round(n * 10) / 10;

interface WeekTypeTotal {
  _id: { type: SportType; week: Date };
  km: number;
}

// Weekly progress, streak and history are derived on each request, never stored.
export async function computeProgress(userId: string, now: Date = new Date()): Promise<ProgressResponse> {
  const { start: weekStart, end: weekEnd } = getWeekBounds(now);
  const oldestWeek = addDays(weekStart, -7 * (STREAK_WEEKS - 1));

  const goals = await Goal.find({ userId }).sort({ createdAt: 1, _id: 1 }).lean();

  // One aggregation: km per sport per week (weeks start Monday in the server timezone).
  const totals = await Activity.aggregate<WeekTypeTotal>([
    { $match: { userId: new Types.ObjectId(userId), date: { $gte: oldestWeek, $lt: weekEnd } } },
    {
      $group: {
        _id: {
          type: '$type',
          week: {
            $dateTrunc: { date: '$date', unit: 'week', startOfWeek: 'monday', timezone: process.env.TZ },
          },
        },
        km: { $sum: '$distanceKm' },
      },
    },
  ]);

  const weekStarts: Date[] = [];
  for (let i = STREAK_WEEKS - 1; i >= 0; i--) weekStarts.push(addDays(weekStart, -7 * i));

  const elapsed = daysElapsed(now);

  const goalProgress: GoalProgress[] = goals.map((goal) => {
    const kmPerWeek = weekStarts.map((ws) =>
      round1(
        totals
          .filter((t) => t._id.week.getTime() === ws.getTime() && (goal.type === 'any' || t._id.type === goal.type))
          .reduce((sum, t) => sum + t.km, 0)
      )
    );
    const met = kmPerWeek.map((km) => km >= goal.targetKm);

    // The current week only counts toward the streak once it is met.
    let streak = met[met.length - 1] ? 1 : 0;
    for (let i = met.length - 2; i >= 0 && met[i]; i--) streak++;

    const doneKm = kmPerWeek[kmPerWeek.length - 1];
    return {
      goalId: String(goal._id),
      type: goal.type,
      targetKm: goal.targetKm,
      active: goal.active,
      doneKm,
      percent: Math.round((doneKm / goal.targetKm) * 100),
      remainingKm: round1(Math.max(0, goal.targetKm - doneKm)),
      daysLeft: daysLeft(now),
      onTrack: doneKm >= goal.targetKm * (elapsed / 7),
      streak,
      history: weekStarts.slice(-HISTORY_WEEKS).map((ws, i) => {
        const idx = STREAK_WEEKS - HISTORY_WEEKS + i;
        return { weekStart: ws.toISOString(), km: kmPerWeek[idx], met: met[idx] };
      }),
    };
  });

  const primary = goals.find((g) => g.active);
  return {
    primaryGoalId: primary ? String(primary._id) : null,
    weekStart: weekStart.toISOString(),
    weekEnd: weekEnd.toISOString(),
    goals: goalProgress,
  };
}

// Feedback message after logging/editing, based on the goal this sport counts toward.
export function progressMessage(progress: ProgressResponse, type: SportType, date: Date): string {
  const active = progress.goals.filter((g) => g.active);
  const goal = active.find((g) => g.type === type) ?? active.find((g) => g.type === 'any');
  if (!goal) return 'Activity saved';

  const inWeek = date >= new Date(progress.weekStart) && date < new Date(progress.weekEnd);
  if (!inWeek) return "Activity saved (outside this week's goal)";
  if (goal.doneKm >= goal.targetKm) return 'Weekly goal completed!';
  return `${goal.remainingKm.toFixed(1)} km to go this week`;
}
