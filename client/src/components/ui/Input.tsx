import type { InputHTMLAttributes, ReactNode } from 'react';
import { cn } from '../../utils/cn';

export const inputClass = (hasError = false): string =>
  cn(
    'w-full rounded-lg border bg-white px-3 py-2 text-sm text-ink placeholder:text-muted transition-colors',
    'focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand',
    hasError ? 'border-red-500' : 'border-line hover:border-ink-2/40'
  );

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  id: string;
  error?: string;
  hint?: ReactNode;
  trailing?: ReactNode;
}

export default function Input({ label, id, error, hint, trailing, className, ...rest }: InputProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          className={cn(inputClass(Boolean(error)), trailing ? 'pr-12' : '')}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          {...rest}
        />
        {trailing && <div className="absolute inset-y-0 right-0 flex items-center pr-2">{trailing}</div>}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-sm text-red-600">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1 text-xs text-muted">{hint}</p>
      )}
    </div>
  );
}
