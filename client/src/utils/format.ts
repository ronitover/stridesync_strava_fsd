import type { GoalType, HighlightReason, SportType } from '../types';

export const SPORT_LABELS: Record<GoalType, string> = {
  run: 'Run',
  ride: 'Ride',
  walk: 'Walk',
  swim: 'Swim',
  hike: 'Hike',
  any: 'Any sport',
};

export const SPORTS: SportType[] = ['run', 'ride', 'walk', 'swim', 'hike'];

export function formatKm(km: number): string {
  return km.toFixed(1);
}

// Targets read nicer without a trailing ".0" (e.g. "20 km").
export function formatTarget(km: number): string {
  return Number.isInteger(km) ? String(km) : km.toFixed(1);
}

// Minutes per unit as "m:ss".
export function formatPace(minutes: number): string {
  const totalSeconds = Math.round(minutes * 60);
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatSpeed(kmh: number): string {
  return kmh.toFixed(1);
}

export function formatDuration(minutes: number): string {
  const totalMinutes = Math.round(minutes);
  const h = Math.floor(totalMinutes / 60);
  const m = Math.round(totalMinutes % 60);
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export interface PaceInfo {
  value: string;
  unit: string;
  label: string;
}

// Run/walk/hike use min/km, rides use km/h, swims use min/100m.
export function paceFor(type: SportType, distanceKm: number, durationMin: number): PaceInfo {
  if (type === 'ride') return { value: formatSpeed(distanceKm / (durationMin / 60)), unit: 'km/h', label: 'Speed' };
  if (type === 'swim') return { value: formatPace(durationMin / (distanceKm * 10)), unit: '/100m', label: 'Pace' };
  return { value: formatPace(durationMin / distanceKm), unit: '/km', label: 'Pace' };
}

export function relativeTime(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  const diffMin = Math.floor((now.getTime() - date.getTime()) / 60000);
  if (diffMin < 1) return 'just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `${diffH}h ago`;
  const diffD = Math.floor(diffH / 24);
  if (diffD === 1) return 'Yesterday';
  if (diffD < 7) return `${diffD}d ago`;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function fullDate(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit',
  });
}

export function greeting(date: Date = new Date()): string {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function partOfDay(date: Date): string {
  const h = date.getHours();
  if (h < 5) return 'Night';
  if (h < 12) return 'Morning';
  if (h < 14) return 'Lunch';
  if (h < 17) return 'Afternoon';
  if (h < 21) return 'Evening';
  return 'Night';
}

export function defaultTitle(type: SportType, date: Date): string {
  return `${partOfDay(date)} ${SPORT_LABELS[type]}`;
}

export function highlightLabel(reason: HighlightReason, type: SportType): string {
  const sport = SPORT_LABELS[type].toLowerCase();
  if (reason === 'longest') return `Longest ${sport}`;
  if (reason === 'fastest') return 'Fastest pace';
  return `First ${sport}`;
}

// Local YYYY-MM-DD for <input type="date">.
export function toDateInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
