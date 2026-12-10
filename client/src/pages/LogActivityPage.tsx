import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { getErrorField, getErrorMessage } from '../api/api';
import { useGoals } from '../context/GoalContext';
import { useToast } from '../context/ToastContext';
import type { ActivityMutationResponse, SportType } from '../types';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Input, { inputClass } from '../components/ui/Input';
import SportIcon from '../components/SportIcon';
import { SPORTS, SPORT_LABELS, defaultTitle, formatKm, formatTarget, paceFor, toDateInput } from '../utils/format';
import { cn } from '../utils/cn';

interface FormErrors {
  distanceKm?: string;
  durationMin?: string;
  date?: string;
  title?: string;
  notes?: string;
}

// Today keeps the current time; a past date uses the current clock time on that day.
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

function buildDate(dateStr: string): Date {
  const now = new Date();
  if (dateStr === toDateInput(now)) return now;
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, now.getHours(), now.getMinutes());
}

export default function LogActivityPage() {
  const navigate = useNavigate();
  const { progress, primaryGoal, refreshProgress, celebrate } = useGoals();
  const { showToast } = useToast();

  const todayStr = toDateInput(new Date());
  const [type, setType] = useState<SportType>('run');
  const [typeTouched, setTypeTouched] = useState(false);
  const [distance, setDistance] = useState('');
  const [hours, setHours] = useState('');
  const [minutes, setMinutes] = useState('');
  const [date, setDate] = useState(todayStr);
  const [title, setTitle] = useState('');
  const [titleTouched, setTitleTouched] = useState(false);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoError, setPhotoError] = useState('');
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  // Preview URL for the chosen photo, released when it changes.
  useEffect(() => {
    if (!photo) {
      setPhotoPreview(null);
      return;
    }
    const url = URL.createObjectURL(photo);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    e.target.value = '';
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type)) {
      setPhotoError('Choose a JPG, PNG or WebP image');
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setPhotoError('Photo must be 5 MB or smaller');
      return;
    }
    setPhotoError('');
    setPhoto(file);
  }

  useEffect(() => {
    document.title = 'Log activity · StrideSync';
  }, []);

  // Default sport follows the primary goal (run if the goal is "any" or there is none).
  useEffect(() => {
    if (!typeTouched && primaryGoal && primaryGoal.type !== 'any') setType(primaryGoal.type);
  }, [primaryGoal, typeTouched]);

  const autoTitle = defaultTitle(type, date ? buildDate(date) : new Date());
  const shownTitle = titleTouched ? title : autoTitle;

  const distanceKm = Number(distance);
  const durationMin = (Number(hours) || 0) * 60 + (Number(minutes) || 0);
  const hasPaceInputs = distanceKm > 0 && durationMin > 0;
  const pace = hasPaceInputs ? paceFor(type, distanceKm, durationMin) : null;

  const preview = useMemo(() => {
    if (!progress) return null;
    const active = progress.goals.filter((g) => g.active);
    const goal = active.find((g) => g.type === type) ?? active.find((g) => g.type === 'any');
    if (!goal) return null;

    const when = date ? buildDate(date) : new Date();
    const inWeek = when >= new Date(progress.weekStart) && when < new Date(progress.weekEnd);
    const added = inWeek && distanceKm > 0 ? distanceKm : 0;
    const total = Math.round((goal.doneKm + added) * 10) / 10;
    return { goal, inWeek, total, percent: Math.round((total / goal.targetKm) * 100) };
  }, [progress, type, date, distanceKm]);

  function validate(): FormErrors {
    const next: FormErrors = {};
    if (!(distanceKm >= 0.1 && distanceKm <= 500)) next.distanceKm = 'Enter a distance between 0.1 and 500 km';
    if (!(durationMin >= 1 && durationMin <= 1440)) next.durationMin = 'Enter a duration between 1 minute and 24 hours';
    if (!date) next.date = 'Choose a date';
    else if (date > todayStr) next.date = "Date can't be in the future";
    if (shownTitle.length > 80) next.title = 'Keep the title under 80 characters';
    if (notes.length > 280) next.notes = 'Notes must be 280 characters or fewer';
    return next;
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      const res = await api.post<ActivityMutationResponse>('/activities', {
        type,
        distanceKm,
        durationMin,
        date: buildDate(date).toISOString(),
        title: shownTitle.trim(),
        notes: notes.trim(),
      });
      const { activity, goalProgress, message } = res.data;
      if (photo) {
        const form = new FormData();
        form.append('photo', photo);
        try {
          await api.post<{ photoUrl: string }>(`/activities/${activity.id}/photo`, form);
        } catch (err) {
          showToast(getErrorMessage(err, 'Activity saved, but the photo upload failed'), 'error');
        }
      }
      showToast(message, 'success');
      if (activity.isHighlight && activity.highlightReason) {
        const sport = SPORT_LABELS[activity.type].toLowerCase();
        const text =
          activity.highlightReason === 'longest'
            ? `🏅 New personal best: longest ${sport}`
            : activity.highlightReason === 'fastest'
              ? `🏅 New personal best: fastest ${sport} pace`
              : `🏅 First ${sport} logged!`;
        showToast(text, 'info');
      }
      // Celebrate a goal that this save pushed over 100%.
      const before = preview?.goal;
      const after = before && goalProgress.goals.find((g) => g.goalId === before.goalId);
      if (before && after && before.doneKm < before.targetKm && after.doneKm >= after.targetKm) {
        celebrate(after.goalId, goalProgress.weekStart);
      }
      await refreshProgress(goalProgress);
      navigate('/');
    } catch (err) {
      const field = getErrorField(err);
      const message = getErrorMessage(err, 'Could not save activity');
      if (field && ['distanceKm', 'durationMin', 'date', 'title', 'notes'].includes(field)) setErrors({ [field]: message });
      else showToast(message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-2xl font-bold tracking-tight text-ink md:text-3xl">Log activity</h1>
      <p className="mt-1 text-sm text-muted">Your pace and goal progress update as you type.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_320px]">
        <Card className="p-5 sm:p-6">
          <fieldset>
            <legend className="mb-3 text-sm font-medium text-ink">Sport</legend>
            <div className="grid grid-cols-5 gap-2">
              {SPORTS.map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={type === s}
                  onClick={() => {
                    setType(s);
                    setTypeTouched(true);
                  }}
                  className={cn(
                    'flex flex-col items-center gap-1.5 rounded-lg border-2 py-3 text-xs font-semibold transition-colors cursor-pointer sm:text-sm',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2',
                    type === s ? 'border-brand bg-brand-light text-brand' : 'border-line bg-white text-ink-2 hover:border-brand/50'
                  )}
                >
                  <SportIcon type={s} className="h-6 w-6 sm:h-7 sm:w-7" />
                  {SPORT_LABELS[s]}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <Input
              id="distance"
              label="Distance (km)"
              type="number"
              inputMode="decimal"
              min="0.1"
              max="500"
              step="0.01"
              placeholder="e.g. 8"
              value={distance}
              onChange={(e) => setDistance(e.target.value)}
              error={errors.distanceKm}
              autoFocus
            />
            <div>
              <span className="mb-1.5 block text-sm font-medium text-ink" id="duration-label">
                Duration
              </span>
              <div className="grid grid-cols-2 gap-2" role="group" aria-labelledby="duration-label">
                <div className="relative">
                  <input
                    aria-label="Hours"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    max="24"
                    placeholder="0"
                    value={hours}
                    onChange={(e) => setHours(e.target.value)}
                    className={cn(inputClass(Boolean(errors.durationMin)), 'pr-8')}
                  />
                  <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted">h</span>
                </div>
                <div className="relative">
                  <input
                    aria-label="Minutes"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    max="1440"
                    placeholder="44"
                    value={minutes}
                    onChange={(e) => setMinutes(e.target.value)}
                    className={cn(inputClass(Boolean(errors.durationMin)), 'pr-10')}
                  />
                  <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted">min</span>
                </div>
              </div>
              {errors.durationMin && <p className="mt-1 text-sm text-red-600">{errors.durationMin}</p>}
            </div>
            <Input id="date" label="Date" type="date" max={todayStr} value={date} onChange={(e) => setDate(e.target.value)} error={errors.date} />
            <Input
              id="title"
              label="Title"
              value={shownTitle}
              onChange={(e) => {
                setTitle(e.target.value);
                setTitleTouched(true);
              }}
              error={errors.title}
              hint={titleTouched ? undefined : 'Auto-filled from the time of day. Edit it if you like.'}
            />
          </div>

          <div className="mt-4">
            <label htmlFor="notes" className="mb-1.5 block text-sm font-medium text-ink">
              Notes <span className="font-normal text-muted">(optional)</span>
            </label>
            <textarea
              id="notes"
              rows={3}
              maxLength={280}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="How did it feel?"
              className={cn(inputClass(Boolean(errors.notes)), 'resize-none')}
            />
            <div className="mt-1 flex justify-between text-xs">
              <span className="text-red-600">{errors.notes}</span>
              <span className="tabular-nums text-muted">{notes.length}/280</span>
            </div>
          </div>

          <div className="mt-4">
            <span className="mb-1.5 block text-sm font-medium text-ink">
              Photo <span className="font-normal text-muted">(optional)</span>
            </span>
            {photoPreview ? (
              <div className="flex items-center gap-3">
                <img src={photoPreview} alt="Selected photo preview" className="h-20 w-28 rounded-lg border border-line object-cover" />
                <div className="min-w-0 text-sm">
                  <p className="truncate font-medium text-ink">{photo?.name}</p>
                  <button type="button" onClick={() => setPhoto(null)} className="mt-1 text-sm font-semibold text-red-600 hover:text-red-700 cursor-pointer">
                    Remove photo
                  </button>
                </div>
              </div>
            ) : (
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-line px-4 py-5 text-sm font-medium text-ink-2 transition-colors hover:border-brand hover:text-brand focus-within:ring-2 focus-within:ring-brand">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <circle cx="9" cy="11" r="2" />
                  <path d="M21 17l-5-5-8 7" />
                </svg>
                Add a photo (JPG, PNG or WebP, up to 5 MB)
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhoto} className="sr-only" aria-label="Add a photo" />
              </label>
            )}
            {photoError && <p className="mt-1 text-sm text-red-600">{photoError}</p>}
          </div>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2 lg:sticky lg:top-[124px] lg:grid-cols-1">
          <Card className="p-5" aria-live="polite">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Live {pace?.label.toLowerCase() ?? (type === 'ride' ? 'speed' : 'pace')}</p>
            <p className="mt-2 text-3xl font-extrabold tabular-nums text-ink">
              {pace ? pace.value : '–:––'}
              <span className="ml-1 text-base font-semibold text-muted">{pace?.unit ?? (type === 'ride' ? 'km/h' : type === 'swim' ? '/100m' : '/km')}</span>
            </p>
            <p className="mt-1 text-xs text-muted">{pace ? `${formatKm(distanceKm)} km in ${durationMin} min` : 'Enter distance and duration'}</p>
          </Card>

          <Card className="p-5" aria-live="polite">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Goal preview</p>
            {preview ? (
              <>
                <p className="mt-2 text-sm font-medium text-ink">
                  {preview.inWeek ? (
                    <>
                      This will bring you to{' '}
                      <span className="font-bold tabular-nums">
                        {formatKm(preview.total)} / {formatTarget(preview.goal.targetKm)} km ({preview.percent}%)
                      </span>
                    </>
                  ) : (
                    "Outside this week — won't change current progress"
                  )}
                </p>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-line">
                  <div
                    className={cn('h-full rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none', preview.percent >= 100 ? 'bg-success' : 'bg-brand')}
                    style={{ width: `${Math.min(preview.percent, 100)}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-muted">
                  {SPORT_LABELS[preview.goal.type]} goal · currently {formatKm(preview.goal.doneKm)} km
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm text-muted">No active goal for {SPORT_LABELS[type].toLowerCase()}s. It still counts in your feed.</p>
            )}
          </Card>
          <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-1">
            <Button type="button" variant="secondary" onClick={() => navigate(-1)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving} className="flex-1 sm:flex-none lg:flex-1">
              Save activity
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
