import { Schema, model, Types, type Model, type HydratedDocument } from 'mongoose';
import bcrypt from 'bcryptjs';

export interface IUser {
  name: string;
  email: string;
  passwordHash: string;
  following: Types.ObjectId[];
  avatarColor: string;
  createdAt: Date;
  updatedAt: Date;
}

interface IUserMethods {
  matchPassword(plain: string): Promise<boolean>;
}

type UserModel = Model<IUser, object, IUserMethods>;

const userSchema = new Schema<IUser, UserModel, IUserMethods>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 40 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    following: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    avatarColor: { type: String, default: '#FC4C02' },
  },
  { timestamps: true }
);

userSchema.method('matchPassword', function (this: HydratedDocument<IUser>, plain: string) {
  return bcrypt.compare(plain, this.passwordHash);
});

export const User = model<IUser, UserModel>('User', userSchema);
