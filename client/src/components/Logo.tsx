import { cn } from '../utils/cn';

// Flat orange stride mark: two forward chevrons.
function StrideMark({ className = 'h-5 w-6', color = '#FC4C02' }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 28 22" className={className} aria-hidden="true">
      <path d="M2 0h7l9 11-9 11H2l9-11z" fill={color} />
      <path d="M13 0h7l8 11-8 11h-7l8-11z" fill={color} opacity="0.55" />
    </svg>
  );
}

// The mark on a small tile, used for the photo watermark.
export function LogoMark({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center justify-center rounded-md bg-white', className)} aria-hidden="true">
      <StrideMark className="h-[55%] w-[70%]" />
    </span>
  );
}

interface LogoProps {
  light?: boolean;
  compact?: boolean;
  className?: string;
}

export default function Logo({ light = false, compact = false, className }: LogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <StrideMark color={light ? '#FFFFFF' : '#FC4C02'} />
      <span className={cn('text-[19px] font-black tracking-[-0.03em]', light ? 'text-white' : 'text-ink', compact && 'hidden sm:inline')}>
        StrideSync
      </span>
    </span>
  );
}
