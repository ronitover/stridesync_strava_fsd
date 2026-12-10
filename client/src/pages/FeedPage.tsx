import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api, { getErrorMessage } from '../api/api';
import { useAuth } from '../context/AuthContext';
import type { Activity, FeedResponse, SportType } from '../types';
import ActivityCard from '../components/ActivityCard';
import FeedFilterBar, { type FeedFilters } from '../components/FeedFilterBar';
import EmptyState from '../components/EmptyState';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { SPORTS } from '../utils/format';

const FEED_LIMIT = 50;

export default function FeedPage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [items, setItems] = useState<Activity[] | null>(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    document.title = 'Feed · StrideSync';
  }, []);

  // Filters live in the URL so they survive a refresh. New users who follow nobody default to Everyone.
  const typeParam = params.get('type');
  const filters: FeedFilters = {
    scope: params.get('scope') === 'all' || (!params.get('scope') && !user?.following.length) ? 'all' : 'following',
    type: typeParam && SPORTS.includes(typeParam as SportType) ? (typeParam as SportType) : null,
    highlights: params.get('highlights') === '1',
    hideShort: params.get('short') === 'hide',
  };

  function updateFilters(patch: Partial<FeedFilters>) {
    const next = { ...filters, ...patch };
    const p = new URLSearchParams();
    p.set('scope', next.scope);
    if (next.type) p.set('type', next.type);
    if (next.highlights) p.set('highlights', '1');
    if (next.hideShort) p.set('short', 'hide');
    setParams(p, { replace: true });
  }

  const { scope, type, highlights, hideShort } = filters;

  useEffect(() => {
    let cancelled = false;
    setItems(null);
    setError('');
    api
      .get<FeedResponse>('/feed', {
        params: { scope, type: type ?? undefined, highlights: highlights ? 'true' : undefined, minKm: hideShort ? 2 : undefined, limit: FEED_LIMIT },
      })
      .then((res) => {
        if (cancelled) return;
        setItems(res.data.items);
        setTotal(res.data.total);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(getErrorMessage(err, 'Could not load the feed'));
      });
    return () => {
      cancelled = true;
    };
  }, [scope, type, highlights, hideShort, reloadKey]);

  const countText =
    items === null ? 'Loading…' : total > items.length ? `Showing latest ${items.length} of ${total} activities` : `Showing ${total} ${total === 1 ? 'activity' : 'activities'}`;

  function handleDeleted(id: string) {
    setItems((current) => current?.filter((a) => a.id !== id) ?? null);
    setTotal((t) => t - 1);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="min-w-0 space-y-4 lg:col-span-2">
        <h1 className="text-2xl font-bold tracking-tight text-ink md:text-3xl">Smart Feed</h1>
        <FeedFilterBar
          filters={filters}
          countText={countText}
          onChange={updateFilters}
          onClear={() => updateFilters({ type: null, highlights: false, hideShort: false })}
        />

        {error ? (
          <Card>
            <EmptyState title="Feed unavailable" description={error} action={<Button onClick={() => setReloadKey((k) => k + 1)}>Try again</Button>} />
          </Card>
        ) : items === null ? (
          <div className="space-y-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-52 animate-pulse rounded-card bg-line/60" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <Card>
            <EmptyState
              illustration="route"
              title="Nothing matches these filters"
              description={
                scope === 'following'
                  ? 'Try switching to Everyone or clearing a filter to see more activities.'
                  : 'Try clearing a filter to see more activities.'
              }
              action={
                <Button variant="secondary" onClick={() => updateFilters({ type: null, highlights: false, hideShort: false })}>
                  Clear filters
                </Button>
              }
            />
          </Card>
        ) : (
          <div className="space-y-4">
            {items.map((a, i) => (
              <ActivityCard key={a.id} activity={a} index={i} onDeleted={handleDeleted} />
            ))}
          </div>
        )}
      </div>

      <aside className="space-y-6 lg:pt-[52px]">
        <Card className="p-5">
          <h2 className="font-bold text-ink">How the filters work</h2>
          <ul className="mt-3 space-y-3 text-sm text-ink-2">
            <li>
              <span className="font-semibold text-ink">Following / Everyone.</span> Your circle, or every athlete on StrideSync.
            </li>
            <li>
              <span className="font-semibold text-ink">Highlights only.</span> Personal bests: an athlete's longest, fastest or first effort in a sport.
            </li>
            <li>
              <span className="font-semibold text-ink">Hide short.</span> Drops quick commutes and strolls under 2 km.
            </li>
          </ul>
          <p className="mt-4 text-xs text-muted">Filters are saved in the page address, so a refresh or a shared link keeps them.</p>
        </Card>
      </aside>
    </div>
  );
}
