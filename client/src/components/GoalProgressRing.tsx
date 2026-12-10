import { useEffect, useState, type ReactNode } from 'react';

interface GoalProgressRingProps {
  percent: number;
  size?: number;
  stroke?: number;
  children?: ReactNode;
}

// The ring is clamped at 100% visually; the label shows the real numbers.
export default function GoalProgressRing({ percent, size = 180, stroke = 14, children }: GoalProgressRingProps) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(Math.min(Math.max(percent, 0), 100)));
    return () => cancelAnimationFrame(id);
  }, [percent]);

  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const complete = percent >= 100;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="currentColor" strokeWidth={stroke} className="text-line" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - shown / 100)}
          className={`${complete ? 'text-success' : 'text-brand'} transition-[stroke-dashoffset,color] duration-[900ms] ease-out motion-reduce:transition-none`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}
