export type SportType = 'run' | 'ride' | 'walk' | 'swim' | 'hike';
export type GoalType = SportType | 'any';
export type HighlightReason = 'first' | 'longest' | 'fastest';

export const SPORTS: SportType[] = ['run', 'ride', 'walk', 'swim', 'hike'];
export const GOAL_TYPES: GoalType[] = [...SPORTS, 'any'];
export const SPORT_LABELS: Record<GoalType, string> = {
  run: 'Run',
  ride: 'Ride',
  walk: 'Walk',
  swim: 'Swim',
  hike: 'Hike',
  any: 'Any sport',
};

export interface WeekHistory {
  weekStart: string;
  km: number;
  met: boolean;
}

export interface GoalProgress {
  goalId: string;
  type: GoalType;
  targetKm: number;
  active: boolean;
  doneKm: number;
  percent: number;
  remainingKm: number;
  daysLeft: number;
  onTrack: boolean;
  streak: number;
  history: WeekHistory[];
}

export interface ProgressResponse {
  primaryGoalId: string | null;
  weekStart: string;
  weekEnd: string;
  goals: GoalProgress[];
}

export interface UserSummary {
  id: string;
  name: string;
  avatarColor: string;
}

export interface ActivityDTO {
  id: string;
  type: SportType;
  title: string;
  distanceKm: number;
  durationMin: number;
  date: string;
  notes: string;
  isHighlight: boolean;
  highlightReason: HighlightReason | null;
  kudosCount: number;
  liked: boolean;
  user: UserSummary;
  route?: [number, number][];
  photoUrl?: string | null;
}
