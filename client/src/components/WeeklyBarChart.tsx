import { useState } from 'react';
import type { WeekHistory } from '../types';
import { formatKm, formatTarget } from '../utils/format';

interface WeeklyBarChartProps {
  history: WeekHistory[];
  targetKm: number;
}

const WIDTH = 640;
const HEIGHT = 240;
const PAD = { top: 20, right: 12, bottom: 32, left: 36 };

function weekLabel(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export default function WeeklyBarChart({ history, targetKm }: WeeklyBarChartProps) {
  const [hover, setHover] = useState<number | null>(null);

  const maxKm = Math.max(targetKm * 1.2, ...history.map((h) => h.km), 1);
  const plotW = WIDTH - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const slot = plotW / history.length;
  const barW = Math.min(slot * 0.6, 44);
  const y = (km: number) => PAD.top + plotH - (km / maxKm) * plotH;
  const metCount = history.filter((h) => h.met).length;
  const summary = `Weekly distance for the last ${history.length} weeks against a ${formatTarget(targetKm)} km target. Goal met in ${metCount} of ${history.length} weeks. ${history
    .map((h) => `${weekLabel(h.weekStart)}: ${formatKm(h.km)} km`)
    .join(', ')}.`;

  const ticks = [0, maxKm / 2, maxKm].map((v) => Math.round(v));

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={summary} className="h-auto w-full">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(t)} y2={y(t)} className="stroke-line" strokeWidth="1" />
            <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" className="fill-muted text-[11px] tabular-nums">
              {t}
            </text>
          </g>
        ))}

        {history.map((h, i) => {
          const x = PAD.left + slot * i + (slot - barW) / 2;
          const barH = Math.max(y(0) - y(h.km), h.km > 0 ? 2 : 0);
          const isCurrent = i === history.length - 1;
          return (
            <g key={h.weekStart} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={PAD.left + slot * i} y={PAD.top} width={slot} height={plotH} fill="transparent" />
              <rect
                x={x}
                y={y(0) - barH}
                width={barW}
                height={barH}
                rx="4"
                className={`${h.met ? 'fill-brand' : 'fill-[#C9C9D1]'} transition-opacity motion-safe:animate-[grow_500ms_ease-out_both] ${hover !== null && hover !== i ? 'opacity-60' : ''}`}
                style={{ transformBox: 'fill-box', transformOrigin: 'bottom', animationDelay: `${i * 50}ms` }}
              />
              <text x={x + barW / 2} y={HEIGHT - 10} textAnchor="middle" className={`text-[11px] ${isCurrent ? 'fill-ink font-semibold' : 'fill-muted'}`}>
                {isCurrent ? 'This wk' : weekLabel(h.weekStart)}
              </text>
            </g>
          );
        })}

        <g className="motion-safe:animate-[fade-in_400ms_ease-out_450ms_both]">
        <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(targetKm)} y2={y(targetKm)} className="stroke-ink-2" strokeWidth="1.5" strokeDasharray="6 5" />
        <text x={WIDTH - PAD.right} y={y(targetKm) - 6} textAnchor="end" className="fill-ink-2 text-[11px] font-semibold">
          Target {formatTarget(targetKm)} km
        </text>
        </g>
      </svg>

      {hover !== null && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-lg bg-ink px-3 py-2 text-xs text-white shadow-lg"
          style={{
            left: `${((PAD.left + slot * hover + slot / 2) / WIDTH) * 100}%`,
            top: `${(y(history[hover].km) / HEIGHT) * 100}%`,
          }}
        >
          <p className="font-semibold">Week of {weekLabel(history[hover].weekStart)}</p>
          <p className="tabular-nums">
            {formatKm(history[hover].km)} km · {history[hover].met ? 'Goal met ✓' : 'Missed'}
          </p>
        </div>
      )}
    </div>
  );
}
