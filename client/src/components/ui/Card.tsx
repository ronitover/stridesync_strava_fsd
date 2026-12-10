import type { HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

// Flat by default; `elevated` is reserved for the one primary card on a screen.
export default function Card({ className, elevated = false, ...rest }: HTMLAttributes<HTMLDivElement> & { elevated?: boolean }) {
  return <div className={cn('rounded-card border border-line bg-white', elevated && 'shadow-card', className)} {...rest} />;
}
