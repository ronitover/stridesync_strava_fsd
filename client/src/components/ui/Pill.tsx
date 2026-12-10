import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

type Tone = 'success' | 'warning' | 'neutral' | 'brand';

const tones: Record<Tone, string> = {
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/15 text-[#8a5d00]',
  neutral: 'bg-surface text-muted border border-line',
  brand: 'bg-brand-light text-brand-dark',
};

export default function Pill({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold', tones[tone])}>
      {children}
    </span>
  );
}
