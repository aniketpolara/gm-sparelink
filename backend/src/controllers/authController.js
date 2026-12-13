import { User } from '../models/User.js';
import { signToken } from '../middleware/auth.js';
import { ApiError, badRequest } from '../utils/ApiError.js';
import { str } from '../utils/helpers.js';

export const login = async (req, res) => {
  const email = str(req.body?.email).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!email || !password) throw badRequest('Email and password are required');
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) throw new ApiError(401, 'Invalid email or password');
  res.json({ token: signToken(user), user });
};

export const me = (req, res) => res.json({ user: req.user });

export const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (typeof newPassword !== 'string' || newPassword.length < 8) throw badRequest('New password must be at least 8 characters');
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(String(currentPassword || '')))) throw badRequest('Current password is incorrect');
  user.password = newPassword;
  await user.save();
  res.json({ message: 'Password updated', token: signToken(user) });
};
