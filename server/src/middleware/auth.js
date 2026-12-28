import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { createError } from './errorHandler.js';

export const cookieOptions = {
  httpOnly: true,
  sameSite: env.isProd ? 'none' : 'lax',
  secure: env.isProd,
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

export function signToken(userId) {
  return jwt.sign({ userId }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

export async function requireAuth(req, res, next) {
  try {
    let token = req.cookies?.token;

    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return next(createError(401, 'Please log in first'));
    }

    const payload = jwt.verify(token, env.JWT_SECRET);
    const user = await User.findById(payload.userId).select('name email');

    if (!user) {
      return next(createError(401, 'User not found'));
    }

    req.user = user;
    next();
  } catch {
    next(createError(401, 'Invalid or expired token'));
  }
}
