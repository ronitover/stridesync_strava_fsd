import { useState } from 'react';
import api, { getErrorMessage } from '../api/api';
import { useToast } from '../context/ToastContext';
import { cn } from '../utils/cn';

interface KudosButtonProps {
  activityId: string;
  initialCount: number;
  initialLiked: boolean;
  isOwn: boolean;
}

export default function KudosButton({ activityId, initialCount, initialLiked, isOwn }: KudosButtonProps) {
  const [count, setCount] = useState(initialCount);
  const [liked, setLiked] = useState(initialLiked);
  const [pop, setPop] = useState(0);
  const { showToast } = useToast();

  async function toggle() {
    const previous = { count, liked };
    // Optimistic update, rolled back if the request fails.
    setLiked(!liked);
    setCount(count + (liked ? -1 : 1));
    if (!liked) setPop((p) => p + 1);
    try {
      const res = await api.post<{ count: number; liked: boolean }>(`/activities/${activityId}/kudos`);
      setCount(res.data.count);
      setLiked(res.data.liked);
    } catch (err) {
      setLiked(previous.liked);
      setCount(previous.count);
      showToast(getErrorMessage(err, 'Could not update kudos'), 'error');
    }
  }

  if (isOwn) {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-muted tabular-nums">
        <ThumbIcon filled={false} />
        {count} {count === 1 ? 'kudo' : 'kudos'}
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={liked}
      aria-label={liked ? 'Remove kudos' : 'Give kudos'}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold tabular-nums transition-colors cursor-pointer',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
        liked ? 'bg-brand-light text-brand' : 'text-ink-2 hover:bg-surface'
      )}
    >
      <span key={pop} className={pop > 0 && liked ? 'motion-safe:animate-[pop_300ms_ease-out]' : ''}>
        <ThumbIcon filled={liked} />
      </span>
      {count}
    </button>
  );
}

function ThumbIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 10v11H3V10h4zm0 0l4-8a3 3 0 013 3v4h5.5a2 2 0 012 2.3l-1.4 8A2 2 0 0118.1 21H7" />
    </svg>
  );
}
