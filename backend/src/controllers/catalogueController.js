import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { ClientCatalogue } from '../models/ClientCatalogue.js';
import { Setting, PUBLIC_SETTING_FIELDS } from '../models/Setting.js';
import { serializeProduct, serializeCategory } from '../services/catalogueSerializer.js';
import { ApiError, badRequest, notFound } from '../utils/ApiError.js';
import { escapeRegex, pageParams, pick, str } from '../utils/helpers.js';

/* ---------- Resolvers: decide the catalogue context. Price permission is set ONLY here. ---------- */

export const resolvePublic = (req, _res, next) => {
  req.catalogue = { type: 'public', showPrices: false, includeInactive: false };
  next();
};

const TOKEN_RX = /^[A-Za-z0-9_-]{20,64}$/;

export const resolveClient = async (req, _res, next) => {
  const { token } = req.params;
  if (!TOKEN_RX.test(token)) throw notFound('Catalogue link not found');
  const link = await ClientCatalogue.findOne({ token });
  if (!link) throw notFound('Catalogue link not found');
  if (!link.isUsable()) throw new ApiError(410, 'This catalogue link has expired or been deactivated. Please contact us for a new link.');
  // Track last access, at most once per 5 minutes per link.
  if (!link.lastAccessedAt || Date.now() - link.lastAccessedAt.getTime() > 5 * 60_000) {
    ClientCatalogue.updateOne({ _id: link._id }, { lastAccessedAt: new Date() }).catch(() => {});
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

const visibleCategoryFilter = (ctx) => (ctx.includeInactive ? {} : { status: 'active' });

const buildProductFilter = async (ctx, { q, category }) => {
  const categories = await Category.find(visibleCategoryFilter(ctx)).select('_id name slug').lean();
  let categoryIds = categories.map((c) => c._id);
  const filter = {};
  if (!ctx.includeInactive) filter.status = 'active';

  if (category) {
    const cat = categories.find((c) => c.slug === category);
    if (!cat) throw notFound('Category not found');
    categoryIds = [cat._id];
  }
  filter.categoryId = { $in: categoryIds };

  if (q) {
    if (q.length > 100) throw badRequest('Search query too long');
    const rx = new RegExp(escapeRegex(q), 'i');
    const matchingCats = categories.filter((c) => rx.test(c.name)).map((c) => c._id);
    filter.$or = [{ name: rx }, { sku: rx }, { description: rx }, { quality: rx }, { categoryId: { $in: matchingCats } }];
  }
  return filter;
};

// Sorting by price is deliberately not offered: it would leak relative ordering of hidden prices.
const SORTS = { newest: { createdAt: -1, _id: -1 }, name: { name: 1, _id: 1 }, 'name-desc': { name: -1, _id: -1 } };

/* ---------- Handlers ---------- */

export const getCatalogueInfo = async (req, res) => {
  const ctx = req.catalogue;
  const [settings, categories, counts] = await Promise.all([
    Setting.get(),
    Category.find(visibleCategoryFilter(ctx)).sort({ name: 1 }).collation({ locale: 'en' }).lean(),
    Product.aggregate([{ $match: ctx.includeInactive ? {} : { status: 'active' } }, { $group: { _id: '$categoryId', n: { $sum: 1 } } }]),
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.n]));
  res.json({
    catalogue: { type: ctx.type, mode: ctx.mode, showPrices: ctx.showPrices, client: ctx.client || null, preview: !!ctx.preview },
    settings: pick(settings.toObject(), PUBLIC_SETTING_FIELDS),
    categories: categories.map((c) => serializeCategory(c, countMap.get(String(c._id)) || 0)),
  });
};

export const listCatalogueProducts = async (req, res) => {
  const ctx = req.catalogue;
  const q = str(req.query.q);
  if (req.route?.path === '/search' && !q) throw badRequest('Search query "q" is required');
  const { page, limit, skip } = pageParams(req.query, { maxLimit: 60, defLimit: 24 });
  const filter = await buildProductFilter(ctx, { q, category: str(req.query.category) });
  const sort = SORTS[str(req.query.sort)] || SORTS.newest;

  const [items, total] = await Promise.all([
    Product.find(filter).populate('categoryId', 'name slug').sort(sort).collation({ locale: 'en' }).skip(skip).limit(limit).lean(),
    Product.countDocuments(filter),
  ]);
  res.json({
    products: items.map((p) => serializeProduct(p, ctx.showPrices, { preview: ctx.preview })),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
    query: q,
  });
};

export const getCatalogueProduct = async (req, res) => {
  const ctx = req.catalogue;
  const filter = { slug: String(req.params.slug).toLowerCase() };
  if (!ctx.includeInactive) filter.status = 'active';
  const product = await Product.findOne(filter).populate('categoryId', 'name slug status').lean();
  if (!product || (!ctx.includeInactive && product.categoryId?.status !== 'active')) throw notFound('Product not found');

  const relatedFilter = { categoryId: product.categoryId._id, _id: { $ne: product._id } };
  if (!ctx.includeInactive) relatedFilter.status = 'active';
  const related = await Product.find(relatedFilter).populate('categoryId', 'name slug').sort({ createdAt: -1 }).limit(4).lean();

  res.json({
    product: serializeProduct(product, ctx.showPrices, { detail: true, preview: ctx.preview }),
    related: related.map((p) => serializeProduct(p, ctx.showPrices, { preview: ctx.preview })),
  });
};

export const getCatalogueCategory = async (req, res) => {
  const ctx = req.catalogue;
  const category = await Category.findOne({ slug: String(req.params.slug).toLowerCase(), ...visibleCategoryFilter(ctx) }).lean();
  if (!category) throw notFound('Category not found');
  res.json({ category: serializeCategory(category) });
};
