import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { one } from '../config/db.js';
import { mapUser } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';

export const signToken = (user) => jwt.sign({ sub: String(user._id), role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

export const protect = async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new ApiError(401, 'Authentication required');
  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new ApiError(401, 'Session expired or invalid. Please log in again.');
  }
  const user = mapUser(await one('SELECT id, name, email, role, created_at FROM users WHERE id = ?', [Number(payload.sub)]));
  if (!user) throw new ApiError(401, 'User no longer exists');
  req.user = user;
  next();
};

export const authorize = (...roles) => (req, _res, next) => {
  if (!roles.includes(req.user?.role)) throw new ApiError(403, 'You do not have permission for this action');
  next();
};
