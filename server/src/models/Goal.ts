import { Schema, model, Types } from 'mongoose';
import { GOAL_TYPES, type GoalType } from '../types/index.js';

export interface IGoal {
  userId: Types.ObjectId;
  type: GoalType;
  targetKm: number;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const goalSchema = new Schema<IGoal>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: GOAL_TYPES, required: true },
    targetKm: { type: Number, required: true, min: 1, max: 1000 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Database-level backstop for "at most one active goal per sport".
goalSchema.index({ userId: 1, type: 1 }, { unique: true, partialFilterExpression: { active: true } });

export const Goal = model<IGoal>('Goal', goalSchema);
