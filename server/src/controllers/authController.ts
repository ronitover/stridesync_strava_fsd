import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { Types } from 'mongoose';
import { User } from '../models/User.js';
import { generateToken } from '../utils/generateToken.js';
import { asyncHandler, HttpError } from '../middleware/errorHandler.js';
import { currentUserId } from '../middleware/auth.js';

const AVATAR_COLORS = ['#FC4C02', '#2563EB', '#15803D', '#9333EA', '#BE185D', '#0E7490', '#B45309'];

interface PublicUserSource {
  _id: Types.ObjectId;
  name: string;
  email: string;
  avatarColor: string;
  following: Types.ObjectId[];
}

export function toPublicUser(u: PublicUserSource) {
  return {
    id: String(u._id),
    name: u.name,
    email: u.email,
    avatarColor: u.avatarColor,
    following: u.following.map(String),
  };
}

export const register = asyncHandler(async (req: Request, res: Response) => {
  const { name, email, password } = req.body as { name: string; email: string; password: string };

  if (await User.exists({ email })) {
    throw new HttpError(409, 'An account with this email already exists', 'email');
  }

  const count = await User.countDocuments();
  const user = await User.create({
    name,
    email,
    passwordHash: await bcrypt.hash(password, 10),
    avatarColor: AVATAR_COLORS[count % AVATAR_COLORS.length],
  });

  res.status(201).json({ token: generateToken(String(user._id)), user: toPublicUser(user) });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body as { email: string; password: string };

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await user.matchPassword(password))) {
    throw new HttpError(401, 'Invalid email or password');
  }

  res.json({ token: generateToken(String(user._id)), user: toPublicUser(user) });
});

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  const user = await User.findById(currentUserId(req)).lean();
  if (!user) throw new HttpError(401, 'Session expired, please log in again');
  res.json({ user: toPublicUser(user) });
});
