export type SportType = 'run' | 'ride' | 'walk' | 'swim' | 'hike';
export type GoalType = SportType | 'any';
export type HighlightReason = 'first' | 'longest' | 'fastest';

export interface User {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
  following: string[];
}

export interface UserSummary {
  id: string;
  name: string;
  avatarColor: string;
}

export interface Activity {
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

export interface AuthResponse {
  token: string;
  user: User;
}

export interface FeedResponse {
  items: Activity[];
  page: number;
  hasMore: boolean;
  total: number;
}

export interface ActivityMutationResponse {
  activity: Activity;
  goalProgress: ProgressResponse;
  message: string;
}

export interface WeekTotals {
  km: number;
  minutes: number;
  count: number;
}

export interface WeekDay {
  date: string;
  km: number;
  count: number;
}

export interface WeekStats {
  days: WeekDay[];
  thisWeek: WeekTotals;
  lastWeek: WeekTotals;
  totalActivities: number;
}

export interface ApiError {
  message: string;
  field?: string;
}
