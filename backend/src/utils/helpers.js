import mongoose from 'mongoose';
import { badRequest } from './ApiError.js';

export const slugify = (str) =>
  String(str).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'item';

/** Generates a slug unique within `Model`, ignoring the document `excludeId`. */
export const uniqueSlug = async (Model, name, excludeId) => {
  const base = slugify(name);
  let slug = base;
  for (let i = 2; await Model.exists({ slug, _id: { $ne: excludeId } }); i++) slug = `${base}-${i}`;
  return slug;
};

export const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Query values can be arrays (?a=1&a=2); always take a single trimmed string. */
export const str = (v) => (Array.isArray(v) ? v[0] : v ?? '').toString().trim();

export const pageParams = (query, { maxLimit = 100, defLimit = 20 } = {}) => {
  const page = Math.max(1, parseInt(str(query.page), 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(str(query.limit), 10) || defLimit));
  return { page, limit, skip: (page - 1) * limit };
};

export const assertId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw badRequest('Invalid id');
  return id;
};

export const toBool = (v) => v === true || v === 'true' || v === 1 || v === '1';

export const pick = (obj = {}, keys) => Object.fromEntries(keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));
