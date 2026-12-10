import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import api from '../api/api';
import { useAuth } from './AuthContext';
import type { GoalProgress, ProgressResponse } from '../types';

interface GoalContextValue {
  progress: ProgressResponse | null;
  primaryGoal: GoalProgress | null;
  loading: boolean;
  refreshProgress: (fresh?: ProgressResponse) => Promise<void>;
  celebrating: boolean;
  celebrate: (goalId: string, weekStart: string) => void;
}

const GoalContext = createContext<GoalContextValue | null>(null);

export function GoalProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [progress, setProgress] = useState<ProgressResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [celebrating, setCelebrating] = useState(false);

  // Confetti plays once per goal per week, the first time it reaches 100%.
  const celebrate = useCallback((goalId: string, weekStart: string) => {
    const key = `stridesync_celebrated_${goalId}_${weekStart}`;
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, '1');
    setCelebrating(true);
    setTimeout(() => setCelebrating(false), 1700);
  }, []);

  // Pass the progress returned by a mutation to skip an extra request.
  const refreshProgress = useCallback(async (fresh?: ProgressResponse) => {
    if (fresh) {
      setProgress(fresh);
      return;
    }
    const res = await api.get<ProgressResponse>('/goals/progress');
    setProgress(res.data);
  }, []);

  useEffect(() => {
    if (!user) {
      setProgress(null);
      return;
    }
    setLoading(true);
    refreshProgress()
      .catch(() => setProgress(null))
      .finally(() => setLoading(false));
  }, [user, refreshProgress]);

  const primaryGoal = progress?.goals.find((g) => g.goalId === progress.primaryGoalId) ?? null;

  return (
    <GoalContext.Provider value={{ progress, primaryGoal, loading, refreshProgress, celebrating, celebrate }}>{children}</GoalContext.Provider>
  );
}

export function useGoals(): GoalContextValue {
  const ctx = useContext(GoalContext);
  if (!ctx) throw new Error('useGoals must be used inside GoalProvider');
  return ctx;
}
