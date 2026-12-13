import { one, q } from '../config/db.js';
import { isLinkUsable, mapCategory, mapClientLink, mapProduct, mapSettings, PRODUCT_SELECT, PUBLIC_SETTING_FIELDS } from '../models/index.js';
import { serializeProduct, serializeCategory } from '../services/catalogueSerializer.js';
import { ApiError, badRequest, notFound } from '../utils/ApiError.js';
import { likeContains, pageParams, pagination, str } from '../utils/helpers.js';

/* ---------- Resolvers: decide the catalogue context. Price permission is set ONLY here. ---------- */

export const resolvePublic = (req, _res, next) => {
  req.catalogue = { type: 'public', showPrices: false, includeInactive: false };
  next();
};

const TOKEN_RX = /^[A-Za-z0-9_-]{20,64}$/;

export const resolveClient = async (req, _res, next) => {
  const { token } = req.params;
  if (!TOKEN_RX.test(token)) throw notFound('Catalogue link not found');
  const link = mapClientLink(await one('SELECT * FROM client_catalogues WHERE token = ?', [token]));
  if (!link) throw notFound('Catalogue link not found');
  if (!isLinkUsable(link)) throw new ApiError(410, 'This catalogue link has expired or been deactivated. Please contact us for a new link.');
  // Track last access, at most once per 5 minutes per link.
  if (!link.lastAccessedAt || Date.now() - new Date(link.lastAccessedAt).getTime() > 5 * 60_000) {
    q('UPDATE client_catalogues SET last_accessed_at = ? WHERE id = ?', [new Date(), link._id]).catch(() => {});
  }
  req.catalogue = {
    type: 'client',
    showPrices: link.showPrices === true,
    includeInactive: false,
    client: { name: link.clientName, company: link.companyName },
  };
  next();
};

/** Admin-only preview (requires `protect`). Includes inactive items, flagged as drafts. */
export const resolvePreview = (req, _res, next) => {
  const { mode } = req.params;
  if (!['public', 'private'].includes(mode)) throw notFound();
  req.catalogue = { type: 'preview', mode, showPrices: mode === 'private', includeInactive: true, preview: true };
  next();
};

/* ---------- Helpers ---------- */

/** Visibility conditions for products joined with categories (p, c). */
const visibility = (ctx) => (ctx.includeInactive ? [] : ["p.status = 'active'", "c.status = 'active'"]);

const findVisibleCategory = async (ctx, slug) =>
  mapCategory(await one(`SELECT * FROM categories WHERE slug = ? ${ctx.includeInactive ? '' : "AND status = 'active'"}`, [String(slug).toLowerCase()]));

// Sorting by price is deliberately not offered: it would leak relative ordering of hidden prices.
const SORTS = { newest: 'p.created_at DESC, p.id DESC', name: 'p.name ASC, p.id ASC', 'name-desc': 'p.name DESC, p.id DESC' };

/* ---------- Handlers ---------- */

export const getCatalogueInfo = async (req, res) => {
  const ctx = req.catalogue;
  const [settings, categories] = await Promise.all([
    one('SELECT * FROM settings WHERE id = 1'),
    q(
      `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id ${ctx.includeInactive ? '' : "AND p.status = 'active'"}) AS product_count
       FROM categories c ${ctx.includeInactive ? '' : "WHERE c.status = 'active'"} ORDER BY c.name`
    ),
  ]);
  const s = mapSettings(settings);
  res.json({
    catalogue: { type: ctx.type, mode: ctx.mode, showPrices: ctx.showPrices, client: ctx.client || null, preview: !!ctx.preview },
    settings: Object.fromEntries(PUBLIC_SETTING_FIELDS.map((k) => [k, s[k]])),
    categories: categories.map(mapCategory).map((c) => serializeCategory(c, c.productCount)),
  });
};

export const listCatalogueProducts = async (req, res) => {
  const ctx = req.catalogue;
  const qs = str(req.query.q);
  if (req.route?.path === '/search' && !qs) throw badRequest('Search query "q" is required');
  if (qs.length > 100) throw badRequest('Search query too long');
  const { page, limit, offset } = pageParams(req.query, { maxLimit: 60, defLimit: 24 });

  const where = visibility(ctx);
  const params = [];
  const category = str(req.query.category);
  if (category) {
    const cat = await findVisibleCategory(ctx, category);
    if (!cat) throw notFound('Category not found');
    where.push('p.category_id = ?');
    params.push(cat._id);
  }
  if (qs) {
    const like = likeContains(qs);
    where.push('(p.name LIKE ? OR p.sku LIKE ? OR p.description LIKE ? OR p.quality LIKE ? OR c.name LIKE ?)');
    params.push(like, like, like, like, like);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const sort = SORTS[str(req.query.sort)] || SORTS.newest;

  const [rows, [{ total }]] = await Promise.all([
    q(`${PRODUCT_SELECT} ${whereSql} ORDER BY ${sort} LIMIT ? OFFSET ?`, [...params, limit, offset]),
    q(`SELECT COUNT(*) AS total FROM products p JOIN categories c ON c.id = p.category_id ${whereSql}`, params),
  ]);
  res.json({
    products: rows.map(mapProduct).map((p) => serializeProduct(p, ctx.showPrices, { preview: ctx.preview })),
    pagination: pagination(page, limit, total),
    query: qs,
  });
};

export const getCatalogueProduct = async (req, res) => {
  const ctx = req.catalogue;
  const vis = visibility(ctx);
  const product = mapProduct(await one(`${PRODUCT_SELECT} WHERE ${['p.slug = ?', ...vis].join(' AND ')}`, [String(req.params.slug).toLowerCase()]));
  if (!product) throw notFound('Product not found');

  const related = await q(`${PRODUCT_SELECT} WHERE ${['p.category_id = ?', 'p.id <> ?', ...vis].join(' AND ')} ORDER BY p.created_at DESC LIMIT 4`, [
    product.categoryId._id,
    product._id,
  ]);
  res.json({
    product: serializeProduct(product, ctx.showPrices, { detail: true, preview: ctx.preview }),
    related: related.map(mapProduct).map((p) => serializeProduct(p, ctx.showPrices, { preview: ctx.preview })),
  });
};

export const getCatalogueCategory = async (req, res) => {
  const category = await findVisibleCategory(req.catalogue, req.params.slug);
  if (!category) throw notFound('Category not found');
  res.json({ category: serializeCategory(category) });
};
