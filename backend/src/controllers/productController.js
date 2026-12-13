import { one, q } from '../config/db.js';
import { mapProduct, PRODUCT_SELECT } from '../models/index.js';
import { badRequest, notFound } from '../utils/ApiError.js';
import { assertId, buildSet, likeContains, pageParams, pagination, str, uniqueSlug } from '../utils/helpers.js';
import { STATUS, validate } from '../utils/validate.js';
import { parseImage, cleanupReplacedImage } from './imageInput.js';
import { optimizedImage } from '../services/imageService.js';

const SCHEMA = {
  name: { type: 'string', required: true, max: 150, label: 'Product name' },
  description: { type: 'string', max: 5000, label: 'Description' },
  quality: { type: 'string', max: 60, label: 'Quality' },
  rate: { type: 'number', min: 0, max: 1e9, nullable: true, label: 'Rate' },
  showPrice: { type: 'boolean' },
  sku: { type: 'string', max: 60, label: 'SKU' },
  categoryId: { type: 'number', required: true, min: 1, label: 'Category' },
  status: { type: 'string', oneOf: STATUS, label: 'Status' },
};
const COLUMNS = {
  name: 'name', slug: 'slug', description: 'description', quality: 'quality', rate: 'rate', showPrice: 'show_price',
  sku: 'sku', categoryId: 'category_id', status: 'status', imageUrl: 'image_url', imagePublicId: 'image_public_id',
};
const SORTS = { name: 'p.name', rate: 'p.rate', quality: 'p.quality', createdAt: 'p.created_at', updatedAt: 'p.updated_at' };

const normalize = async (body, partial) => {
  const data = validate(body, SCHEMA, { partial });
  if ('sku' in data) data.sku = data.sku ? data.sku.toUpperCase() : null; // empty SKU -> NULL (no unique clash)
  if (data.categoryId && !(await one('SELECT id FROM categories WHERE id = ?', [data.categoryId]))) throw badRequest('Selected category does not exist');
  const image = parseImage(body.image);
  if (image !== undefined) Object.assign(data, { imageUrl: image?.url ?? null, imagePublicId: image?.publicId ?? null });
  return { data, image };
};

const findById = async (id) => mapProduct(await one(`${PRODUCT_SELECT} WHERE p.id = ?`, [id]));
const withThumb = (p) => ({ ...p, thumb: optimizedImage(p.image, 200)?.thumb || null });

export const listProducts = async (req, res) => {
  const { page, limit, offset } = pageParams(req.query);
  const where = [];
  const params = [];
  const qs = str(req.query.q);
  const category = str(req.query.category);
  const status = str(req.query.status);
  const price = str(req.query.price);
  if (qs) {
    const like = likeContains(qs);
    where.push('(p.name LIKE ? OR p.sku LIKE ? OR p.quality LIKE ? OR p.description LIKE ?)');
    params.push(like, like, like, like);
  }
  if (category) { where.push('p.category_id = ?'); params.push(assertId(category)); }
  if (STATUS.includes(status)) { where.push('p.status = ?'); params.push(status); }
  if (price === 'visible') where.push('p.show_price = 1');
  if (price === 'hidden') where.push('p.show_price = 0');
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const sort = SORTS[str(req.query.sort)] || 'p.created_at';
  const dir = str(req.query.order) === 'asc' ? 'ASC' : 'DESC';

  const [rows, [{ total }]] = await Promise.all([
    q(`${PRODUCT_SELECT} ${whereSql} ORDER BY ${sort} ${dir}, p.id ${dir} LIMIT ? OFFSET ?`, [...params, limit, offset]),
    q(`SELECT COUNT(*) AS total FROM products p ${whereSql}`, params),
  ]);
  res.json({ products: rows.map(mapProduct).map(withThumb), pagination: pagination(page, limit, total) });
};

export const getProduct = async (req, res) => {
  const product = await findById(assertId(req.params.id));
  if (!product) throw notFound('Product not found');
  res.json({ product: withThumb(product) });
};

export const listQualities = async (_req, res) => {
  const rows = await q("SELECT DISTINCT quality FROM products WHERE quality <> '' ORDER BY quality");
  res.json({ qualities: rows.map((r) => r.quality) });
};

export const createProduct = async (req, res) => {
  const { data } = await normalize(req.body, false);
  data.slug = await uniqueSlug('products', data.name);
  const { sql, params } = buildSet(data, COLUMNS);
  const { insertId } = await q(`INSERT INTO products SET ${sql}`, params);
  res.status(201).json({ product: await findById(insertId) });
};

export const updateProduct = async (req, res) => {
  const id = assertId(req.params.id);
  const existing = await findById(id);
  if (!existing) throw notFound('Product not found');
  const { data, image } = await normalize(req.body, true);
  if (data.name && data.name !== existing.name) data.slug = await uniqueSlug('products', data.name, id);
  const { sql, params } = buildSet(data, COLUMNS);
  if (sql) await q(`UPDATE products SET ${sql} WHERE id = ?`, [...params, id]);
  const product = await findById(id);
  if (image !== undefined) cleanupReplacedImage(existing.image, product.image);
  res.json({ product });
};

export const deleteProduct = async (req, res) => {
  const id = assertId(req.params.id);
  const existing = await findById(id);
  if (!existing) throw notFound('Product not found');
  await q('DELETE FROM products WHERE id = ?', [id]);
  cleanupReplacedImage(existing.image, null);
  res.json({ message: 'Product deleted' });
};

const patch = (column, check) => async (req, res) => {
  const value = check(req.body);
  const id = assertId(req.params.id);
  const { affectedRows } = await q(`UPDATE products SET ${column} = ? WHERE id = ?`, [value, id]);
  if (!affectedRows) throw notFound('Product not found');
  res.json({ product: await findById(id) });
};

export const setPriceVisibility = patch('show_price', (b) => {
  if (typeof b?.showPrice !== 'boolean') throw badRequest('showPrice must be true or false');
  return b.showPrice;
});

export const setStatus = patch('status', (b) => {
  if (!STATUS.includes(b?.status)) throw badRequest('status must be "active" or "inactive"');
  return b.status;
});
