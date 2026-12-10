import Chip from './ui/Chip';
import SportIcon from './SportIcon';
import type { SportType } from '../types';
import { SPORTS, SPORT_LABELS } from '../utils/format';
import { cn } from '../utils/cn';

export type FeedScope = 'following' | 'all';

export interface FeedFilters {
  scope: FeedScope;
  type: SportType | null;
  highlights: boolean;
  hideShort: boolean;
}

interface FeedFilterBarProps {
  filters: FeedFilters;
  countText: string;
  onChange: (patch: Partial<FeedFilters>) => void;
  onClear: () => void;
}

export default function FeedFilterBar({ filters, countText, onChange, onClear }: FeedFilterBarProps) {
  const hasFilters = filters.type !== null || filters.highlights || filters.hideShort;

  return (
    <div className="sticky top-[57px] z-20 -mx-4 border-b border-line bg-surface/90 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-card sm:border sm:bg-white/90 sm:px-4">
      <div className="flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Feed scope" className="inline-flex rounded-lg bg-surface p-1 sm:bg-surface">
          {(['following', 'all'] as FeedScope[]).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={filters.scope === s}
              onClick={() => onChange({ scope: s })}
              className={cn(
                'rounded-md px-3 py-1 text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                filters.scope === s ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink'
              )}
            >
              {s === 'following' ? 'Following' : 'Everyone'}
            </button>
          ))}
        </div>
        <p className="ml-auto text-sm tabular-nums text-muted">{countText}</p>
      </div>

      <div className="mt-3 flex gap-2 overflow-x-auto pb-1 md:flex-wrap md:overflow-visible">
        <Chip active={filters.type === null} onClick={() => onChange({ type: null })}>
          All
        </Chip>
        {SPORTS.map((s) => (
          <Chip key={s} active={filters.type === s} onClick={() => onChange({ type: filters.type === s ? null : s })}>
            <SportIcon type={s} className="h-4 w-4" />
            {SPORT_LABELS[s]}
          </Chip>
        ))}
        <span className="mx-1 w-px shrink-0 bg-line md:hidden" aria-hidden="true" />
        <Chip active={filters.highlights} onClick={() => onChange({ highlights: !filters.highlights })}>
          ★ Highlights only
        </Chip>
        <Chip active={filters.hideShort} onClick={() => onChange({ hideShort: !filters.hideShort })}>
          Hide short (&lt; 2 km)
        </Chip>
        {hasFilters && (
          <button type="button" onClick={onClear} className="shrink-0 rounded px-2 py-1.5 text-sm font-semibold text-ink-2 underline-offset-4 hover:text-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand cursor-pointer">
            Clear all
          </button>
        )}
      </div>
    </div>
  );
}
