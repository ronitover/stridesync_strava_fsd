import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../api/api';
import { useGoals } from '../context/GoalContext';
import { useToast } from '../context/ToastContext';
import type { GoalProgress } from '../types';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Pill from '../components/ui/Pill';
import GoalForm from '../components/GoalForm';
import GoalProgressRing from '../components/GoalProgressRing';
import WeeklyBarChart from '../components/WeeklyBarChart';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import SportIcon from '../components/SportIcon';
import { SPORT_LABELS, formatKm, formatTarget } from '../utils/format';
import { cn } from '../utils/cn';

function statusPill(g: GoalProgress) {
  if (!g.active) return <Pill tone="neutral">Paused</Pill>;
  if (g.percent >= 100) return <Pill tone="success">Completed ✓</Pill>;
  return g.onTrack ? <Pill tone="success">On track</Pill> : <Pill tone="warning">Behind pace</Pill>;
}

export default function GoalsPage() {
  const { progress, primaryGoal, refreshProgress } = useGoals();
  const { showToast } = useToast();
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<GoalProgress | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [chartGoalId, setChartGoalId] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Goals · StrideSync';
  }, []);

  const goals = progress?.goals ?? [];
  const chartGoal = goals.find((g) => g.goalId === chartGoalId) ?? primaryGoal ?? goals[0] ?? null;

  async function afterChange(message: string) {
    await refreshProgress();
    showToast(message, 'success');
  }

  async function toggleActive(g: GoalProgress) {
    setBusyId(g.goalId);
    try {
      await api.put(`/goals/${g.goalId}`, { active: !g.active });
      await afterChange(g.active ? `${SPORT_LABELS[g.type]} goal paused` : `${SPORT_LABELS[g.type]} goal resumed`);
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update goal'), 'error');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/goals/${deleteTarget.goalId}`);
      setDeleteTarget(null);
      await afterChange('Goal deleted');
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not delete goal'), 'error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink md:text-3xl">Goals &amp; progress</h1>
          <p className="mt-1 text-sm text-muted">Weekly targets reset every Monday. Your oldest active goal shows in the bar at the top.</p>
        </div>
        {!creating && (
          <Button
            onClick={() => {
              setCreating(true);
              setEditingId(null);
            }}
          >
            + New goal
          </Button>
        )}
      </div>

      {creating && (
        <GoalForm
          onCancel={() => setCreating(false)}
          onSaved={() => {
            setCreating(false);
            void afterChange('Goal created');
          }}
        />
      )}

      {!progress ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[0, 1].map((i) => (
            <div key={i} className="h-44 animate-pulse rounded-card bg-line/60" />
          ))}
        </div>
      ) : goals.length === 0 && !creating ? (
        <Card>
          <EmptyState
            illustration="trophy"
            title="No goals yet"
            description="Pick a sport and a weekly distance. Every activity you log will move the needle."
            action={<Button onClick={() => setCreating(true)}>Create your first goal</Button>}
          />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {goals.map((g) =>
            editingId === g.goalId ? (
              <GoalForm
                key={g.goalId}
                goalId={g.goalId}
                initialType={g.type}
                initialTarget={g.targetKm}
                onCancel={() => setEditingId(null)}
                onSaved={() => {
                  setEditingId(null);
                  void afterChange('Goal updated');
                }}
              />
            ) : (
              <Card
                key={g.goalId}
                className={cn('p-5 transition-shadow', !g.active && 'bg-surface/60', chartGoal?.goalId === g.goalId && 'ring-2 ring-brand/30')}
              >
                <div className="flex items-center gap-5">
                  <div className={cn(!g.active && 'opacity-50 grayscale')}>
                    <GoalProgressRing percent={g.percent} size={104} stroke={10}>
                      <span className="text-lg font-extrabold tabular-nums text-ink">{g.percent}%</span>
                    </GoalProgressRing>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-ink">
                      <SportIcon type={g.type} className="h-5 w-5 text-brand" />
                      <h2 className="font-bold">{SPORT_LABELS[g.type]}</h2>
                      {g.goalId === progress.primaryGoalId && <Pill tone="brand">Primary</Pill>}
                    </div>
                    <p className="mt-1 text-xl font-bold tabular-nums text-ink">
                      {formatKm(g.doneKm)} <span className="text-sm font-semibold text-muted">/ {formatTarget(g.targetKm)} km this week</span>
                    </p>
                    <div className="mt-2">{statusPill(g)}</div>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                  <Button size="sm" variant="secondary" onClick={() => setChartGoalId(g.goalId)} aria-pressed={chartGoal?.goalId === g.goalId}>
                    History
                  </Button>
                  <Button size="sm" variant="secondary" loading={busyId === g.goalId} onClick={() => toggleActive(g)}>
                    {g.active ? 'Pause' : 'Resume'}
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setEditingId(g.goalId);
                      setCreating(false);
                    }}
                  >
                    Edit
                  </Button>
                  <Button size="sm" variant="ghost" className="ml-auto text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => setDeleteTarget(g)}>
                    Delete
                  </Button>
                </div>
              </Card>
            )
          )}
        </div>
      )}

      {chartGoal && (
        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-ink">
              {SPORT_LABELS[chartGoal.type]} goal · last 8 weeks
            </h2>
            <div className="flex items-center gap-4 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-brand" /> Met
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#C9C9D1]" /> Missed
              </span>
            </div>
          </div>
          <div className="mt-4">
            <WeeklyBarChart history={chartGoal.history} targetKm={chartGoal.targetKm} />
          </div>
          <p className="mt-2 text-sm text-muted">
            Goal met in <span className="font-semibold text-ink">{chartGoal.history.filter((h) => h.met).length} of 8</span> weeks. Past weeks are measured against the current target.
          </p>
        </Card>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete goal?"
        message={deleteTarget ? `Your ${SPORT_LABELS[deleteTarget.type].toLowerCase()} goal of ${formatTarget(deleteTarget.targetKm)} km/week will be removed. Your activities stay.` : ''}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
