import { q } from '../config/db.js';
import { badRequest } from './ApiError.js';

export const slugify = (str) =>
  String(str).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'item';

/** Slug unique within `table` (a trusted, hard-coded name), ignoring row `excludeId`. */
export const uniqueSlug = async (table, name, excludeId = 0) => {
  const base = slugify(name);
  let slug = base;
  for (let i = 2; (await q(`SELECT 1 FROM ${table} WHERE slug = ? AND id <> ? LIMIT 1`, [slug, excludeId])).length; i++) slug = `${base}-${i}`;
  return slug;
};

/** Escape LIKE wildcards; returns a %contains% pattern. */
export const likeContains = (s) => `%${String(s).replace(/[\\%_]/g, '\\$&')}%`;

/** Query values can be arrays (?a=1&a=2); always take a single trimmed string. */
export const str = (v) => (Array.isArray(v) ? v[0] : typeof v === 'object' && v !== null ? '' : v ?? '').toString().trim();

export const pageParams = (query, { maxLimit = 100, defLimit = 20 } = {}) => {
  const page = Math.max(1, parseInt(str(query.page), 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(str(query.limit), 10) || defLimit));
  return { page, limit, offset: (page - 1) * limit };
};

export const assertId = (id) => {
  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0) throw badRequest('Invalid id');
  return n;
};

export const toBool = (v) => v === true || v === 'true' || v === 1 || v === '1';

/** Build "col = ?, col2 = ?" from a camelCase object using a whitelist column map. */
export const buildSet = (data, columns) => {
  const keys = Object.keys(data).filter((k) => columns[k] && data[k] !== undefined);
  return { sql: keys.map((k) => `${columns[k]} = ?`).join(', '), params: keys.map((k) => data[k]) };
};

export const pagination = (page, limit, total) => ({ page, limit, total, pages: Math.ceil(total / limit) || 1 });
