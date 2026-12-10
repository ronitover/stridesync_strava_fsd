import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/api';
import { useAuth } from '../context/AuthContext';
import { useGoals } from '../context/GoalContext';
import type { Activity, GoalProgress, WeekStats } from '../types';
import Card from '../components/ui/Card';
import Pill from '../components/ui/Pill';
import StatBlock from '../components/ui/StatBlock';
import { buttonClass } from '../components/ui/Button';
import GoalProgressRing from '../components/GoalProgressRing';
import ActivityCard from '../components/ActivityCard';
import EmptyState from '../components/EmptyState';
import Avatar from '../components/Avatar';
import CountUp from '../components/CountUp';
import SportIcon from '../components/SportIcon';
import { SPORT_LABELS, formatDuration, formatKm, formatTarget } from '../utils/format';
import { cn } from '../utils/cn';
import GoalTrendCard from '../components/GoalTrendCard';

// "8–14 Dec", or "29 Dec – 4 Jan" across months.
function formatWeekRange(weekStartIso: string): string {
  const start = new Date(weekStartIso);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  const month = (d: Date) => d.toLocaleDateString('en-IN', { month: 'short' });
  return month(start) === month(end)
    ? `${start.getDate()}–${end.getDate()} ${month(end)}`
    : `${start.getDate()} ${month(start)} – ${end.getDate()} ${month(end)}`;
}

const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function goalTip(g: GoalProgress): string {
  if (g.doneKm >= g.targetKm) return 'Goal smashed. Anything extra this week is a bonus.';
  if (g.daysLeft === 1) return `${formatKm(g.remainingKm)} km today hits your goal.`;
  return `About ${formatKm(g.remainingKm / g.daysLeft)} km a day for the next ${g.daysLeft} days hits your goal.`;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { progress, primaryGoal } = useGoals();
  const [recent, setRecent] = useState<Activity[] | null>(null);
  const [stats, setStats] = useState<WeekStats | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Dashboard · StrideSync';
  }, []);

  // Reload when progress changes, so the cards reflect a just-logged or deleted activity.
  useEffect(() => {
    let cancelled = false;
    Promise.all([api.get<{ items: Activity[] }>('/activities/me', { params: { limit: 3 } }), api.get<WeekStats>('/stats/week')])
      .then(([a, s]) => {
        if (cancelled) return;
        setRecent(a.data.items);
        setStats(s.data);
      })
      .catch(() => {
        if (!cancelled) setRecent([]);
      });
    return () => {
      cancelled = true;
    };
  }, [progress]);

  const activeGoals = useMemo(() => progress?.goals.filter((g) => g.active) ?? [], [progress]);
  const goal = activeGoals.find((g) => g.goalId === selectedId) ?? primaryGoal ?? activeGoals[0] ?? null;
  const tip = useMemo(() => (goal ? goalTip(goal) : ''), [goal]);

  const weekLabel = progress ? formatWeekRange(progress.weekStart) : '';
  const todayIndex = (new Date().getDay() + 6) % 7;

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="min-w-0 space-y-6 lg:col-span-2">
        <div className="flex min-h-7 items-center justify-between gap-3">
          <h1 className="text-sm font-medium text-muted">
            <span className="font-semibold text-ink">This week</span>
            {weekLabel && <span> · {weekLabel}</span>}
          </h1>
        </div>

        <Card elevated className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-medium text-muted">Weekly goal</h2>
            {activeGoals.length > 1 && (
              <div role="tablist" aria-label="Goals" className="flex gap-1 rounded-lg bg-surface p-1">
                {activeGoals.map((g) => (
                  <button
                    key={g.goalId}
                    role="tab"
                    type="button"
                    aria-selected={goal?.goalId === g.goalId}
                    onClick={() => setSelectedId(g.goalId)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                      goal?.goalId === g.goalId ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink'
                    )}
                  >
                    <SportIcon type={g.type} className="h-4 w-4" />
                    {SPORT_LABELS[g.type]}
                  </button>
                ))}
              </div>
            )}
          </div>

          {!progress ? (
            <div className="mt-6 flex items-center gap-8">
              <div className="h-[180px] w-[180px] animate-pulse rounded-full bg-line/70" />
              <div className="flex-1 space-y-3">
                <div className="h-5 w-1/2 animate-pulse rounded bg-line/70" />
                <div className="h-4 w-3/4 animate-pulse rounded bg-line/70" />
              </div>
            </div>
          ) : goal ? (
            <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row sm:gap-8">
              <GoalProgressRing percent={goal.percent}>
                <span className="text-3xl font-extrabold tabular-nums text-ink">
                  <CountUp value={goal.doneKm} format={formatKm} durationMs={900} />
                </span>
                <span className="text-sm font-medium tabular-nums text-muted">/ {formatTarget(goal.targetKm)} km</span>
                <span className="mt-1 text-xs font-semibold tabular-nums text-muted">
                  <CountUp value={goal.percent} durationMs={900} />%
                </span>
              </GoalProgressRing>
              <div className="w-full flex-1 space-y-4">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h3 className="text-xl font-extrabold tracking-tight text-ink">
                    {goal.type === 'any' ? 'Any sport' : SPORT_LABELS[goal.type]} {formatTarget(goal.targetKm)} km / week
                  </h3>
                  {goal.percent >= 100 ? (
                    <Pill tone="success">Completed ✓</Pill>
                  ) : goal.onTrack ? (
                    <Pill tone="success">On track</Pill>
                  ) : (
                    <Pill tone="warning">Behind pace</Pill>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <StatBlock value={<CountUp value={goal.remainingKm} format={formatKm} />} unit="km" label="To go" />
                  <StatBlock value={goal.daysLeft} unit={goal.daysLeft === 1 ? 'day' : 'days'} label="Left this week" />
                </div>
                <p className="flex items-start gap-2 rounded-lg border border-line px-3 py-2 text-sm text-ink-2">
                  <svg viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0 text-brand" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                    <circle cx="8" cy="8" r="6" />
                    <path d="M8 7.5v3.5M8 5h.01" />
                  </svg>
                  {tip}
                </p>
              </div>
            </div>
          ) : (
            <EmptyState
              illustration="trophy"
              title="No weekly goal yet"
              description="Set a weekly distance goal and every activity you log will count toward it."
              action={
                <Link to="/goals" className={buttonClass('primary')}>
                  Set a weekly goal
                </Link>
              }
            />
          )}
        </Card>

        <Card className="p-5 sm:p-6">
          <h2 className="text-sm font-semibold text-ink">This week</h2>
          <div className="mt-4 grid grid-cols-3 gap-4">
            {stats ? (
              <>
                <StatBlock value={<CountUp value={stats.thisWeek.km} format={formatKm} />} unit="km" label="Distance" />
                <StatBlock value={<CountUp value={stats.thisWeek.minutes} format={formatDuration} />} label="Time" />
                <StatBlock value={<CountUp value={stats.thisWeek.count} />} label="Activities" />
              </>
            ) : (
              [0, 1, 2].map((i) => <div key={i} className="h-14 animate-pulse rounded bg-line/70" />)
            )}
          </div>
          <ol className="mt-5 grid grid-cols-7 gap-1 border-t border-line pt-4" aria-label="Days with activity this week">
            {DAY_LETTERS.map((letter, i) => {
              const day = stats?.days[i];
              const active = (day?.count ?? 0) > 0;
              const isToday = i === todayIndex;
              const label = day ? new Date(day.date).toLocaleDateString('en-IN', { weekday: 'long' }) : letter;
              return (
                <li key={i} className="flex flex-col items-center gap-1.5">
                  <span
                    className={cn(
                      'h-3.5 w-3.5 rounded-full transition-colors',
                      active ? 'bg-brand' : isToday ? 'border-2 border-ink/70 bg-white' : 'bg-line',
                      active && isToday && 'ring-2 ring-ink/70 ring-offset-2'
                    )}
                    title={day ? `${label}: ${formatKm(day.km)} km` : undefined}
                  />
                  <span className={cn('text-[11px] font-medium', isToday ? 'text-ink' : 'text-muted')}>
                    {letter}
                    <span className="sr-only">
                      {' '}
                      {label}, {active ? `${day?.count} ${day?.count === 1 ? 'activity' : 'activities'}` : 'rest day'}
                    </span>
                  </span>
                </li>
              );
            })}
          </ol>
        </Card>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold text-ink">Recent activities</h2>
            <Link to="/feed" className="group inline-flex items-center gap-1 text-sm font-semibold text-ink underline-offset-4 hover:underline">
              View all in feed
              <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span>
            </Link>
          </div>
          {recent === null ? (
            <div className="space-y-4">
              {[0, 1].map((i) => (
                <div key={i} className="h-48 animate-pulse rounded-card bg-line/60" />
              ))}
            </div>
          ) : recent.length === 0 ? (
            <Card>
              <EmptyState
                illustration="shoe"
                title="No activities yet"
                description="Log your first run, ride or walk to start filling your week."
                action={
                  <Link to="/log" className={buttonClass('primary')}>
                    Log your first activity
                  </Link>
                }
              />
            </Card>
          ) : (
            <div className="space-y-4">
              {recent.map((a, i) => (
                <ActivityCard key={a.id} activity={a} index={i} />
              ))}
            </div>
          )}
        </section>
      </div>

      <aside className="space-y-6 lg:pt-[52px]">
        {user && (
          <Card className="p-5">
            <div className="flex items-center gap-3">
              <Avatar name={user.name} color={user.avatarColor} size="lg" />
              <div className="min-w-0">
                <p className="truncate font-bold text-ink">{user.name}</p>
                <p className="truncate text-sm text-muted">{user.email}</p>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-4">
              <StatBlock value={stats?.totalActivities ?? '–'} label="Activities" />
              <StatBlock value={user.following.length} label="Following" />
            </div>
          </Card>
        )}
        {goal && goal.history.length > 1 && <GoalTrendCard goal={goal} />}
      </aside>
    </div>
  );
}
