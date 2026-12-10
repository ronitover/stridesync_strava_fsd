import { useEffect, useRef, useState } from 'react';
import { cn } from '../utils/cn';

interface RouteThumbnailProps {
  route: [number, number][];
  label: string;
  className?: string;
}

const W = 400;
const H = 180;
const PAD = 14;

// Map-style thumbnail: grey background with a faint grid, orange route, green start, red finish.
export default function RouteThumbnail({ route, label, className }: RouteThumbnailProps) {
  const pts = route.map(([x, y]) => [PAD + x * (W - PAD * 2), PAD + y * (H - PAD * 2)] as const);
  const points = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const start = pts[0];
  const finish = pts[pts.length - 1];
  const ref = useRef<HTMLDivElement>(null);
  const [drawn, setDrawn] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // Draw the route when the card scrolls into view.
  useEffect(() => {
    if (drawn || !ref.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setDrawn(true);
          observer.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [drawn]);

  const lineStyle = { strokeDasharray: 1, strokeDashoffset: drawn ? 0 : 1, transition: 'stroke-dashoffset 800ms ease-out' };

  return (
    <div
      ref={ref}
      className={cn('overflow-hidden rounded-lg border border-line bg-[#EEF0F3]', className)}
      style={{
        backgroundImage:
          'linear-gradient(rgba(36,36,40,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(36,36,40,0.06) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
      }}
    >
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label={`Route map for ${label}`} className="h-full w-full">
        <polyline points={points} pathLength={1} style={lineStyle} fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        <polyline data-route points={points} pathLength={1} style={lineStyle} fill="none" stroke="#FC4C02" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        {start && <circle cx={start[0]} cy={start[1]} r="6" fill="#1E9E5A" stroke="#fff" strokeWidth="2.5" />}
        {finish && (
          <circle
            cx={finish[0]}
            cy={finish[1]}
            r="6"
            fill="#DC2626"
            stroke="#fff"
            strokeWidth="2.5"
            style={{ opacity: drawn ? 1 : 0, transition: 'opacity 200ms ease-out 700ms' }}
          />
        )}
      </svg>
    </div>
  );
}
