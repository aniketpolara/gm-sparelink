import { one, q } from '../config/db.js';
import { mapCategory } from '../models/index.js';
import { ApiError, notFound } from '../utils/ApiError.js';
import { assertId, buildSet, likeContains, str, uniqueSlug } from '../utils/helpers.js';
import { STATUS, validate } from '../utils/validate.js';
import { parseImage, cleanupReplacedImage } from './imageInput.js';
import { optimizedImage } from '../services/imageService.js';

const SCHEMA = {
  name: { type: 'string', required: true, max: 80, label: 'Name' },
  description: { type: 'string', max: 1000, label: 'Description' },
  status: { type: 'string', oneOf: STATUS, label: 'Status' },
};
const COLUMNS = { name: 'name', slug: 'slug', description: 'description', status: 'status', imageUrl: 'image_url', imagePublicId: 'image_public_id' };

const withImageCols = (data, image) => (image === undefined ? data : { ...data, imageUrl: image?.url ?? null, imagePublicId: image?.publicId ?? null });
const findById = async (id) => mapCategory(await one('SELECT * FROM categories WHERE id = ?', [id]));

export const listCategories = async (req, res) => {
  const where = [];
  const params = [];
  const qs = str(req.query.q);
  const status = str(req.query.status);
  if (qs) { where.push('c.name LIKE ?'); params.push(likeContains(qs)); }
  if (STATUS.includes(status)) { where.push('c.status = ?'); params.push(status); }
  const rows = await q(
    `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS product_count
     FROM categories c ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY c.name`,
    params
  );
  res.json({ categories: rows.map(mapCategory).map((c) => ({ ...c, thumb: optimizedImage(c.image, 200)?.thumb })) });
};

export const createCategory = async (req, res) => {
  const data = validate(req.body, SCHEMA);
  data.slug = await uniqueSlug('categories', data.name);
  const { sql, params } = buildSet(withImageCols(data, parseImage(req.body.image) ?? null), COLUMNS);
  const { insertId } = await q(`INSERT INTO categories SET ${sql}`, params);
  res.status(201).json({ category: await findById(insertId) });
};

export const updateCategory = async (req, res) => {
  const id = assertId(req.params.id);
  const existing = await findById(id);
  if (!existing) throw notFound('Category not found');
  const data = validate(req.body, SCHEMA, { partial: true });
  if (data.name && data.name !== existing.name) data.slug = await uniqueSlug('categories', data.name, id);
  const image = parseImage(req.body.image);
  const { sql, params } = buildSet(withImageCols(data, image), COLUMNS);
  if (sql) await q(`UPDATE categories SET ${sql} WHERE id = ?`, [...params, id]);
  const category = await findById(id);
  if (image !== undefined) cleanupReplacedImage(existing.image, category.image);
  res.json({ category });
};

export const deleteCategory = async (req, res) => {
  const id = assertId(req.params.id);
  const existing = await findById(id);
  if (!existing) throw notFound('Category not found');
  const { n } = await one('SELECT COUNT(*) AS n FROM products WHERE category_id = ?', [id]);
  if (n) throw new ApiError(409, `Cannot delete: ${n} product(s) belong to this category. Move or delete them first.`);
  await q('DELETE FROM categories WHERE id = ?', [id]);
  cleanupReplacedImage(existing.image, null);
  res.json({ message: 'Category deleted' });
};
