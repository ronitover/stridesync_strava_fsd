import { useEffect, useRef, useState } from 'react';
import api, { assetUrl, getErrorMessage } from '../api/api';
import { useAuth } from '../context/AuthContext';
import { useGoals } from '../context/GoalContext';
import { useToast } from '../context/ToastContext';
import type { Activity, ProgressResponse } from '../types';
import Card from './ui/Card';
import Avatar from './Avatar';
import SportIcon from './SportIcon';
import HighlightBadge from './HighlightBadge';
import KudosButton from './KudosButton';
import ConfirmDialog from './ConfirmDialog';
import RouteThumbnail from './RouteThumbnail';
import PhotoWithStats from './PhotoWithStats';
import { SPORT_LABELS, formatDuration, formatKm, fullDate, paceFor, relativeTime } from '../utils/format';
import { cn } from '../utils/cn';

interface ActivityCardProps {
  activity: Activity;
  index?: number;
  onDeleted?: (id: string) => void;
}

export default function ActivityCard({ activity: a, index = 0, onDeleted }: ActivityCardProps) {
  const { user } = useAuth();
  const { refreshProgress } = useGoals();
  const { showToast } = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isOwn = user?.id === a.user.id;
  const pace = paceFor(a.type, a.distanceKm, a.durationMin);

  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [menuOpen]);

  async function handleDelete() {
    setDeleting(true);
    try {
      const res = await api.delete<{ goalProgress: ProgressResponse }>(`/activities/${a.id}`);
      await refreshProgress(res.data.goalProgress);
      showToast('Activity deleted', 'info');
      setConfirming(false);
      onDeleted?.(a.id);
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not delete activity'), 'error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <article
      aria-label={`${a.title} by ${a.user.name}`}
      className="motion-safe:animate-[rise_320ms_ease-out_backwards]"
      style={{ animationDelay: `${Math.min(index, 9) * 40}ms` }}
    >
    <Card
      className={cn(
        'relative p-4 transition duration-200 hover:-translate-y-0.5 hover:shadow-md motion-reduce:hover:translate-y-0 sm:p-5',
        a.isHighlight && 'border-l-4 border-l-gold'
      )}
    >
      <div className="flex items-start gap-3">
        <Avatar name={a.user.name} color={a.user.avatarColor} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-sm">
            <span className="truncate font-semibold text-ink">{a.user.name}</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted">
            <SportIcon type={a.type} className="h-3.5 w-3.5" />
            <span>{SPORT_LABELS[a.type]}</span>
            <span>·</span>
            <time dateTime={a.date} title={fullDate(a.date)}>
              {relativeTime(a.date)}
            </time>
          </div>
        </div>
        {isOwn && (
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              aria-label="Activity options"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((o) => !o)}
              className="rounded-lg px-2 py-1 text-lg leading-none text-muted hover:bg-surface hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand cursor-pointer"
            >
              ⋯
            </button>
            {menuOpen && (
              <div role="menu" className="absolute right-0 z-10 mt-1 w-36 overflow-hidden rounded-lg border border-line bg-white py-1 shadow-lg">
                <button
                  role="menuitem"
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setConfirming(true);
                  }}
                  className="w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  Delete
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <h3 className="text-lg font-bold leading-snug text-ink">{a.title}</h3>
        {a.isHighlight && a.highlightReason && <HighlightBadge reason={a.highlightReason} type={a.type} />}
      </div>

      {(a.photoUrl || (a.route && a.route.length > 1)) && (
        <div className={cn('mt-3 grid gap-3', a.photoUrl && a.route && a.route.length > 1 && 'md:grid-cols-2')}>
          {a.photoUrl && (
            <PhotoWithStats
              src={assetUrl(a.photoUrl)}
              alt={`Photo from ${a.title}`}
              stats={`${formatKm(a.distanceKm)} km · ${pace.value} ${pace.unit} · ${formatDuration(a.durationMin)}`}
            />
          )}
          {a.route && a.route.length > 1 && (
            <RouteThumbnail route={a.route} label={a.title} className={a.photoUrl ? 'h-[180px] md:h-auto' : 'h-[180px]'} />
          )}
        </div>
      )}

      <dl className="mt-3 grid grid-cols-3 gap-4 border-y border-line/70 py-3">
        <div>
          <dt className="text-[11px] font-medium uppercase tracking-wider text-muted">Distance</dt>
          <dd className="text-lg font-bold tabular-nums text-ink">
            {formatKm(a.distanceKm)} <span className="text-xs font-semibold text-muted">km</span>
          </dd>
        </div>
        <div>
          <dt className="text-[11px] font-medium uppercase tracking-wider text-muted">{pace.label}</dt>
          <dd className="text-lg font-bold tabular-nums text-ink">
            {pace.value} <span className="text-xs font-semibold text-muted">{pace.unit}</span>
          </dd>
        </div>
        <div>
          <dt className="text-[11px] font-medium uppercase tracking-wider text-muted">Time</dt>
          <dd className="text-lg font-bold tabular-nums text-ink">{formatDuration(a.durationMin)}</dd>
        </div>
      </dl>

      {a.notes && <p className="mt-3 line-clamp-2 text-sm text-ink-2">{a.notes}</p>}

      <div className="mt-3 flex items-center">
        <KudosButton activityId={a.id} initialCount={a.kudosCount} initialLiked={a.liked} isOwn={isOwn} />
      </div>

      <ConfirmDialog
        open={confirming}
        title="Delete activity?"
        message={`"${a.title}" will be removed and your goal progress updated. This can't be undone.`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirming(false)}
      />
    </Card>
    </article>
  );
}
