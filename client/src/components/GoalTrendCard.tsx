import type { GoalProgress } from '../types';
import Card from './ui/Card';
import { SPORT_LABELS, formatKm, formatTarget } from '../utils/format';

const W = 240;
const H = 64;
const PAD = 4;

// Sidebar sparkline: weekly distance for the selected goal over the last 8 weeks.
export default function GoalTrendCard({ goal }: { goal: GoalProgress }) {
  const history = goal.history;
  const maxKm = Math.max(goal.targetKm * 1.15, ...history.map((h) => h.km), 1);
  const x = (i: number) => PAD + (i / (history.length - 1)) * (W - PAD * 2);
  const y = (km: number) => H - PAD - (km / maxKm) * (H - PAD * 2);
  const points = history.map((h, i) => `${x(i).toFixed(1)},${y(h.km).toFixed(1)}`).join(' ');
  const met = history.filter((h) => h.met).length;
  const avg = history.reduce((sum, h) => sum + h.km, 0) / history.length;
  const last = history.length - 1;
  const sport = goal.type === 'any' ? 'All sports' : SPORT_LABELS[goal.type];

  return (
    <Card className="p-5">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-ink">Last {history.length} weeks</h2>
        <span className="text-xs text-muted">{sport}</span>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mt-3 h-16 w-full"
        role="img"
        aria-label={`${sport} distance per week for the last ${history.length} weeks: ${history.map((h) => `${formatKm(h.km)} km`).join(', ')}. Target ${formatTarget(goal.targetKm)} km.`}
      >
        <line x1={PAD} x2={W - PAD} y1={y(goal.targetKm)} y2={y(goal.targetKm)} className="stroke-line" strokeWidth="1.5" strokeDasharray="4 4" />
        <polyline points={points} fill="none" className="stroke-ink-2" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={x(last)} cy={y(history[last].km)} r="3.5" className="fill-white stroke-ink" strokeWidth="2" />
      </svg>
      <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-line pt-4 text-sm">
        <div>
          <dt className="text-muted">Goal met</dt>
          <dd className="mt-0.5 font-semibold tabular-nums text-ink">
            {met} of {history.length} weeks
          </dd>
        </div>
        <div>
          <dt className="text-muted">Weekly average</dt>
          <dd className="mt-0.5 font-semibold tabular-nums text-ink">{formatKm(avg)} km</dd>
        </div>
      </dl>
    </Card>
  );
}
