import type { HighlightReason, SportType } from '../types';
import { highlightLabel } from '../utils/format';

export default function HighlightBadge({ reason, type }: { reason: HighlightReason; type: SportType }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-gold/15 px-2.5 py-0.5 text-xs font-semibold text-[#7a5a00]">
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
        <path d="M12 2l2.9 6.1 6.6.8-4.9 4.6 1.3 6.5L12 16.8 6.1 20l1.3-6.5L2.5 8.9l6.6-.8L12 2z" />
      </svg>
      {highlightLabel(reason, type)}
    </span>
  );
}
