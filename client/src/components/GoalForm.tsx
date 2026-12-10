import { useState } from 'react';
import api, { getErrorMessage } from '../api/api';
import type { GoalType } from '../types';
import Card from './ui/Card';
import Button from './ui/Button';
import Chip from './ui/Chip';
import SportIcon from './SportIcon';
import { inputClass } from './ui/Input';
import { SPORTS, SPORT_LABELS } from '../utils/format';
import { cn } from '../utils/cn';

const QUICK_TARGETS = [10, 20, 30, 50];
const GOAL_TYPES: GoalType[] = [...SPORTS, 'any'];

interface GoalFormProps {
  goalId?: string;
  initialType?: GoalType;
  initialTarget?: number;
  onSaved: () => void;
  onCancel: () => void;
}

export default function GoalForm({ goalId, initialType = 'run', initialTarget = 20, onSaved, onCancel }: GoalFormProps) {
  const [type, setType] = useState<GoalType>(initialType);
  const [target, setTarget] = useState(String(initialTarget));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const editing = Boolean(goalId);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const targetKm = Number(target);
    if (!(targetKm >= 1 && targetKm <= 1000)) {
      setError('Target must be between 1 and 1000 km');
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (editing) await api.put(`/goals/${goalId}`, { type, targetKm });
      else await api.post('/goals', { type, targetKm });
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save goal'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="border-brand/40 p-5 ring-4 ring-brand-light">
      <form onSubmit={handleSubmit} noValidate>
        <h2 className="font-bold text-ink">{editing ? 'Edit goal' : 'New weekly goal'}</h2>

        <fieldset className="mt-4">
          <legend className="mb-2 text-sm font-medium text-ink">Sport</legend>
          <div className="flex flex-wrap gap-2">
            {GOAL_TYPES.map((t) => (
              <Chip key={t} active={type === t} onClick={() => setType(t)}>
                <SportIcon type={t} className="h-4 w-4" />
                {SPORT_LABELS[t]}
              </Chip>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-4">
          <legend className="mb-2 text-sm font-medium text-ink">Weekly target</legend>
          <div className="flex flex-wrap items-center gap-2">
            {QUICK_TARGETS.map((km) => (
              <Chip key={km} active={Number(target) === km} onClick={() => setTarget(String(km))}>
                {km} km
              </Chip>
            ))}
            <div className="relative w-32">
              <input
                aria-label="Custom target in km"
                type="number"
                min="1"
                max="1000"
                step="0.5"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className={cn(inputClass(Boolean(error)), 'h-8 py-1 pr-10')}
              />
              <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted">km</span>
            </div>
          </div>
        </fieldset>

        {error && (
          <p role="alert" className="mt-3 text-sm text-red-600">
            {error}
          </p>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" size="sm" loading={saving}>
            {editing ? 'Save changes' : 'Create goal'}
          </Button>
        </div>
      </form>
    </Card>
  );
}
