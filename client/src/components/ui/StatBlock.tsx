import type { ReactNode } from 'react';

interface StatBlockProps {
  value: ReactNode;
  label: string;
  unit?: string;
}

export default function StatBlock({ value, label, unit }: StatBlockProps) {
  return (
    <div>
      <div className="whitespace-nowrap text-2xl font-bold tabular-nums text-ink md:text-3xl">
        {value}
        {unit && <span className="ml-1 text-sm font-semibold text-muted">{unit}</span>}
      </div>
      <div className="mt-1 text-[11px] font-medium uppercase tracking-wider text-muted">{label}</div>
    </div>
  );
}
