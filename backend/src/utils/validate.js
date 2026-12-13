import { ApiError } from './ApiError.js';

/**
 * Tiny validator. Each rule: [key, rules]. Only keys present in `input` are checked unless `required`.
 * Returns a clean object with coerced values; throws 400 with per-field details on failure.
 *   rules: { required, type: 'string'|'number'|'boolean'|'date', max, min, oneOf, pattern, nullable, label }
 */
export const validate = (input = {}, schema, { partial = false } = {}) => {
  const out = {};
  const errors = {};
  for (const [key, r] of Object.entries(schema)) {
    let v = input[key];
    const label = r.label || key;
    if (v === undefined || (r.type === 'string' && v === null)) {
      if (r.required && !partial) errors[key] = `${label} is required`;
      continue;
    }
    if (v === null || v === '') {
      if (r.nullable) { out[key] = null; continue; }
      if (r.type !== 'string') { if (r.required) errors[key] = `${label} is required`; continue; }
    }
    switch (r.type) {
      case 'string':
        if (typeof v !== 'string' && typeof v !== 'number') { errors[key] = `${label} must be text`; continue; }
        v = String(v).trim();
        if (r.required && !v) { errors[key] = `${label} is required`; continue; }
        if (r.max && v.length > r.max) { errors[key] = `${label} must be at most ${r.max} characters`; continue; }
        if (r.pattern && v && !r.pattern.test(v)) { errors[key] = `${label} is invalid`; continue; }
        break;
      case 'number':
        v = Number(v);
        if (!Number.isFinite(v) || (r.min !== undefined && v < r.min) || (r.max !== undefined && v > r.max)) { errors[key] = `${label} must be a valid number`; continue; }
        break;
      case 'boolean':
        v = v === true || v === 'true' || v === 1 || v === '1';
        break;
      case 'date':
        v = new Date(v);
        if (Number.isNaN(v.getTime())) { errors[key] = `${label} is not a valid date`; continue; }
        break;
    }
    if (r.oneOf && !r.oneOf.includes(v)) { errors[key] = `${label} must be one of: ${r.oneOf.join(', ')}`; continue; }
    out[key] = v;
  }
  if (Object.keys(errors).length) throw new ApiError(400, Object.values(errors)[0], errors);
  return out;
};

export const STATUS = ['active', 'inactive'];
export const PHONE = /^[+\d\s()-]*$/;
