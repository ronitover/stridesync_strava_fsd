import { cn } from '../utils/cn';

export default function Logo({ light = false, className }: { light?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill={light ? '#fff' : '#FC4C02'} />
        <path
          d="M9 21l5-10 4 7 2-3 3 6"
          fill="none"
          stroke={light ? '#FC4C02' : '#fff'}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className={cn('text-lg font-extrabold tracking-tight', light ? 'text-white' : 'text-ink')}>
        Stride<span className={light ? 'text-white/85' : 'text-brand'}>Sync</span>
      </span>
    </span>
  );
}
