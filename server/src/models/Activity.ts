import { Schema, model, Types } from 'mongoose';
import { SPORTS, SPORT_LABELS, type SportType, type HighlightReason } from '../types/index.js';

export interface IActivity {
  userId: Types.ObjectId;
  type: SportType;
  title: string;
  distanceKm: number;
  durationMin: number;
  date: Date;
  notes: string;
  isHighlight: boolean;
  highlightReason: HighlightReason | null;
  kudos: Types.ObjectId[];
  route?: [number, number][];
  photoUrl?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

function partOfDay(date: Date): string {
  const h = date.getHours();
  if (h < 5) return 'Night';
  if (h < 12) return 'Morning';
  if (h < 14) return 'Lunch';
  if (h < 17) return 'Afternoon';
  if (h < 21) return 'Evening';
  return 'Night';
}

export function defaultTitle(type: SportType, date: Date): string {
  return `${partOfDay(date)} ${SPORT_LABELS[type]}`;
}

const activitySchema = new Schema<IActivity>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: SPORTS, required: true },
    title: { type: String, trim: true, maxlength: 80 },
    distanceKm: { type: Number, required: true, min: 0.1, max: 500 },
    durationMin: { type: Number, required: true, min: 1, max: 1440 },
    date: { type: Date, required: true },
    notes: { type: String, trim: true, maxlength: 280, default: '' },
    isHighlight: { type: Boolean, default: false },
    highlightReason: { type: String, enum: ['first', 'longest', 'fastest', null], default: null },
    kudos: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    route: { type: [[Number]], default: undefined },
    photoUrl: { type: String, default: null },
  },
  { timestamps: true }
);

activitySchema.index({ userId: 1, date: -1 });
activitySchema.index({ type: 1, date: -1 });

activitySchema.pre('validate', function (next) {
  if (!this.title && this.type && this.date) this.title = defaultTitle(this.type, this.date);
  next();
});

export const Activity = model<IActivity>('Activity', activitySchema);
