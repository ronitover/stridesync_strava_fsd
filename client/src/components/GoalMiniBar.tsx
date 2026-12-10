import { Link } from 'react-router-dom';
import { useGoals } from '../context/GoalContext';
import { SPORT_LABELS, formatKm, formatTarget } from '../utils/format';
import { cn } from '../utils/cn';

export default function GoalMiniBar() {
  const { primaryGoal, progress } = useGoals();

  if (!progress) return <div className="sticky top-[60px] z-30 h-10 border-b border-line bg-white" />;

  if (!primaryGoal) {
    return (
      <Link to="/goals" className="sticky top-[60px] z-30 block border-b border-line bg-white hover:bg-brand-light/50">
        <div className="mx-auto flex h-10 max-w-[1100px] items-center px-4 text-sm font-semibold text-brand">
          Set a weekly goal →
        </div>
      </Link>
    );
  }

  const g = primaryGoal;
  const complete = g.doneKm >= g.targetKm;
  const label = g.type === 'any' ? 'Weekly' : SPORT_LABELS[g.type];

  return (
    <Link
      to="/goals"
      aria-label={`${label} goal: ${formatKm(g.doneKm)} of ${formatTarget(g.targetKm)} km. View goals`}
      className={cn('sticky top-[60px] z-30 block border-b transition-colors', complete ? 'border-[#cfe9db] bg-[#ecf7f1]' : 'border-line bg-white hover:bg-[#fff8f4]')}
    >
      <div className="mx-auto flex h-10 max-w-[1100px] items-center gap-2 overflow-hidden whitespace-nowrap px-4 text-sm">
        <span className={cn('font-semibold', complete ? 'text-success' : 'text-ink')}>{label} goal</span>
        <span className="text-muted">·</span>
        <span className="font-semibold tabular-nums text-ink">
          {formatKm(g.doneKm)} / {formatTarget(g.targetKm)} km
        </span>
        <span className="text-muted">·</span>
        {complete ? (
          <span className="font-semibold text-success">Weekly goal completed ✓</span>
        ) : (
          <>
            <span className="tabular-nums text-ink-2">{formatKm(g.remainingKm)} km to go</span>
            <span className="hidden text-muted sm:inline">·</span>
            <span className="hidden text-ink-2 sm:inline">
              {g.daysLeft} {g.daysLeft === 1 ? 'day' : 'days'} left
            </span>
          </>
        )}
      </div>
      <div className="absolute inset-x-0 bottom-0 h-1 bg-line/60">
        <div
          className={cn('h-full transition-[width] duration-700 ease-out motion-reduce:transition-none', complete ? 'bg-success' : 'bg-brand')}
          style={{ width: `${Math.min(g.percent, 100)}%` }}
        />
      </div>
    </Link>
  );
}
