import type { ReactNode } from 'react';

type Illustration = 'shoe' | 'route' | 'trophy';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
  illustration?: Illustration;
}

const ORANGE = '#FC4C02';
const INK = '#242428';
const GREY = '#E6E6EB';

function Art({ kind }: { kind: Illustration }) {
  if (kind === 'shoe') {
    return (
      <svg viewBox="0 0 120 120" className="h-[120px] w-[120px]" aria-hidden="true">
        <ellipse cx="60" cy="96" rx="44" ry="6" fill={GREY} />
        <path d="M18 84c0-10 4-18 10-24l10-20c2-4 7-5 10-2l6 6c3 3 8 3 11 0l3-3c3-3 8-2 10 2l4 9c4 9 12 14 22 16 6 1 10 6 10 12v4H18z" fill={ORANGE} />
        <path d="M18 84h86v4c0 2-2 4-4 4H22c-2 0-4-2-4-4z" fill={INK} />
        <path d="M44 52l7 7M50 46l7 7M56 41l6 6" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
        <path d="M76 68c6 4 13 6 20 6" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" opacity=".7" />
      </svg>
    );
  }
  if (kind === 'route') {
    return (
      <svg viewBox="0 0 120 120" className="h-[120px] w-[120px]" aria-hidden="true">
        <rect x="10" y="18" width="100" height="84" rx="12" fill={GREY} opacity=".6" />
        <path d="M26 86c10-2 14-14 24-16s16 8 26 2 8-22 16-30" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" strokeDasharray="2 7" />
        <circle cx="26" cy="86" r="5" fill="#1E9E5A" stroke="#fff" strokeWidth="2" />
        <path d="M92 20c-8 0-14 6-14 14 0 10 14 22 14 22s14-12 14-22c0-8-6-14-14-14z" fill={ORANGE} />
        <circle cx="92" cy="34" r="5" fill="#fff" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 120" className="h-[120px] w-[120px]" aria-hidden="true">
      <ellipse cx="60" cy="104" rx="30" ry="5" fill={GREY} />
      <path d="M40 22h40v22c0 13-9 24-20 24S40 57 40 44z" fill={ORANGE} />
      <path d="M40 30H26v6c0 9 7 16 16 16M80 30h14v6c0 9-7 16-16 16" fill="none" stroke={ORANGE} strokeWidth="5" strokeLinecap="round" />
      <path d="M54 68h12v14H54z" fill={INK} />
      <rect x="42" y="82" width="36" height="14" rx="3" fill={INK} />
      <path d="M60 30l3 6 6 1-4 4 1 6-6-3-6 3 1-6-4-4 6-1z" fill="#fff" />
    </svg>
  );
}

export default function EmptyState({ title, description, action, illustration }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center motion-safe:animate-[fade-in_300ms_ease-out]">
      {illustration ? (
        <div className="mb-2">
          <Art kind={illustration} />
        </div>
      ) : (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-light text-brand">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <path d="M3 17l6-6 4 4 8-8M15 7h6v6" />
          </svg>
        </div>
      )}
      <h3 className="font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-xs text-sm text-muted">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
