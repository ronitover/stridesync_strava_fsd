import { Link } from 'react-router-dom';
import { useGoals } from '../context/GoalContext';
import { SPORT_LABELS, formatKm, formatTarget } from '../utils/format';
import { cn } from '../utils/cn';

function MiniRing({ percent, complete }: { percent: number; complete: boolean }) {
  const r = 7;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 18 18" className="h-[18px] w-[18px] -rotate-90" aria-hidden="true">
      <circle cx="9" cy="9" r={r} fill="none" stroke="#E6E6EB" strokeWidth="2.5" />
      <circle
        cx="9"
        cy="9"
        r={r}
        fill="none"
        stroke={complete ? '#1E9E5A' : '#FC4C02'}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - Math.min(percent, 100) / 100)}
        className="transition-[stroke-dashoffset] duration-700 motion-reduce:transition-none"
      />
    </svg>
  );
}

// Compact goal chip in the navbar: the primary goal stays visible on every page.
export default function GoalMiniBar() {
  const { primaryGoal, progress } = useGoals();

  if (!progress) return <span className="h-8 w-24 animate-pulse rounded-full bg-line/70" />;

  if (!primaryGoal) {
    return (
      <Link to="/goals" className="rounded-full px-3 py-1.5 text-sm font-semibold text-brand hover:bg-brand-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
        Set a weekly goal →
      </Link>
    );
  }

  const g = primaryGoal;
  const complete = g.doneKm >= g.targetKm;
  const label = g.type === 'any' ? 'Weekly' : SPORT_LABELS[g.type];

  return (
    <Link
      to="/goals"
      aria-label={
        complete
          ? `${label} goal completed: ${formatKm(g.doneKm)} of ${formatTarget(g.targetKm)} km. View goals`
          : `${label} goal: ${formatKm(g.doneKm)} of ${formatTarget(g.targetKm)} km, ${formatKm(g.remainingKm)} km to go. View goals`
      }
      title={complete ? 'Weekly goal completed ✓' : `${formatKm(g.remainingKm)} km to go · ${g.daysLeft} days left`}
      className={cn(
        'inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-sm font-semibold tabular-nums transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
        complete ? 'border-success/30 bg-success/10 text-success' : 'border-line bg-white text-ink hover:border-ink-2/40'
      )}
    >
      {complete ? (
        <svg data-goal-tick viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 8.5l3.2 3L13 4.5" />
        </svg>
      ) : (
        <MiniRing percent={g.percent} complete={false} />
      )}
      <span className="hidden md:inline">
        {!complete && <span className="text-muted">{label} </span>}
        {formatKm(g.doneKm)} / {formatTarget(g.targetKm)} km
      </span>
      <span className="md:hidden">
        {formatKm(g.doneKm)}/{formatTarget(g.targetKm)}
      </span>
    </Link>
  );
}

// 3px progress line along the bottom edge of the navbar.
export function GoalProgressLine() {
  const { primaryGoal } = useGoals();
  if (!primaryGoal) return <div className="h-[3px] bg-line/60" />;
  const complete = primaryGoal.doneKm >= primaryGoal.targetKm;
  return (
    <div className="h-[3px] bg-line/60">
      <div
        data-goal-line
        className={cn('h-full transition-[width,background-color] duration-700 ease-out motion-reduce:transition-none', complete ? 'bg-success' : 'bg-brand')}
        style={{ width: `${Math.min(primaryGoal.percent, 100)}%` }}
      />
    </div>
  );
}
