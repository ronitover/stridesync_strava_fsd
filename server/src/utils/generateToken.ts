import jwt from 'jsonwebtoken';

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not set');
  return secret;
}

export function generateToken(userId: string): string {
  return jwt.sign({ id: userId }, getJwtSecret(), { expiresIn: '7d' });
}
