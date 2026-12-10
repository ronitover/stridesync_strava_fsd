import type { ButtonHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active: boolean;
}

export default function Chip({ active, className, children, ...rest }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors duration-150 cursor-pointer',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-1',
        active ? 'border-brand bg-brand text-white' : 'border-line bg-white text-ink-2 hover:border-brand hover:text-ink',
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
