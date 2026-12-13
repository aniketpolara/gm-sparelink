import bcrypt from 'bcryptjs';
import { one, q } from '../config/db.js';
import { mapUser } from '../models/index.js';
import { signToken } from '../middleware/auth.js';
import { ApiError, badRequest } from '../utils/ApiError.js';
import { str } from '../utils/helpers.js';

export const hashPassword = (plain) => bcrypt.hash(plain, 12);

export const login = async (req, res) => {
  const email = str(req.body?.email).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!email || !password) throw badRequest('Email and password are required');
  const row = await one('SELECT * FROM users WHERE email = ?', [email]);
  if (!row || !(await bcrypt.compare(password, row.password))) throw new ApiError(401, 'Invalid email or password');
  const user = mapUser(row);
  res.json({ token: signToken(user), user });
};

export const me = (req, res) => res.json({ user: req.user });

export const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (typeof newPassword !== 'string' || newPassword.length < 8) throw badRequest('New password must be at least 8 characters');
  const row = await one('SELECT password FROM users WHERE id = ?', [req.user._id]);
  if (!(await bcrypt.compare(String(currentPassword || ''), row.password))) throw badRequest('Current password is incorrect');
  await q('UPDATE users SET password = ? WHERE id = ?', [await hashPassword(newPassword), req.user._id]);
  res.json({ message: 'Password updated', token: signToken(req.user) });
};
