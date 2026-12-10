export const DAY_MS = 24 * 60 * 60 * 1000;

export interface WeekBounds {
  start: Date;
  end: Date;
}

// A week runs from Monday 00:00 (inclusive) to the next Monday 00:00 (exclusive),
// in the process timezone (Asia/Kolkata).
export function getWeekBounds(date: Date = new Date()): WeekBounds {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const daysSinceMonday = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - daysSinceMonday);
  const end = new Date(start);
  end.setDate(start.getDate() + 7);
  return { start, end };
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

// Monday = 1 ... Sunday = 7 (today counts as elapsed).
export function daysElapsed(date: Date = new Date()): number {
  return ((date.getDay() + 6) % 7) + 1;
}

// Monday = 7 ... Sunday = 1 (today counts as remaining).
export function daysLeft(date: Date = new Date()): number {
  return 8 - daysElapsed(date);
}
