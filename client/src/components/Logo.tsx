import { cn } from '../utils/cn';

// The mark on its own, used for the photo watermark.
export function LogoMark({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#FC4C02" />
      <path d="M9 21l5-10 4 7 2-3 3 6" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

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
