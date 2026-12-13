/**
 * NoSQL-injection guard: strips `$`-prefixed and dotted keys from request bodies.
 * (Express 5's default "simple" query parser never yields nested objects, so req.query is safe.)
 */
const clean = (value) => {
  if (Array.isArray(value)) return value.map(clean);
  if (value && typeof value === 'object') {
    for (const key of Object.keys(value)) {
      if (key.startsWith('$') || key.includes('.')) delete value[key];
      else value[key] = clean(value[key]);
    }
  }
  return value;
};

export const sanitizeBody = (req, _res, next) => {
  if (req.body) clean(req.body);
  next();
};
