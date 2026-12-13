import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { badRequest, notFound } from '../utils/ApiError.js';
import { assertId, escapeRegex, pageParams, pick, str, toBool, uniqueSlug } from '../utils/helpers.js';
import { parseImage, cleanupReplacedImage } from './imageInput.js';
import { optimizedImage } from '../services/imageService.js';

const FIELDS = ['name', 'description', 'quality', 'rate', 'showPrice', 'sku', 'categoryId', 'status'];
const SORTS = { name: 'name', rate: 'rate', createdAt: 'createdAt', updatedAt: 'updatedAt', quality: 'quality' };

const normalize = async (body) => {
  const data = pick(body, FIELDS);
  if ('rate' in data) {
    data.rate = data.rate === '' || data.rate === null ? null : Number(data.rate);
    if (data.rate !== null && (!Number.isFinite(data.rate) || data.rate < 0)) throw badRequest('Rate must be a positive number');
  }
  if ('showPrice' in data) data.showPrice = toBool(data.showPrice);
  if ('sku' in data) data.sku = str(data.sku) || undefined;
  if ('categoryId' in data) {
    assertId(data.categoryId);
    if (!(await Category.exists({ _id: data.categoryId }))) throw badRequest('Selected category does not exist');
  }
  return data;
};

const withThumb = (p) => ({ ...p, thumb: optimizedImage(p.image, 200)?.thumb || null });

export const listProducts = async (req, res) => {
  const { page, limit, skip } = pageParams(req.query);
  const filter = {};
  const q = str(req.query.q);
  const category = str(req.query.category);
  const status = str(req.query.status);
  const priceVisibility = str(req.query.price);
  if (q) {
    const rx = { $regex: escapeRegex(q), $options: 'i' };
    filter.$or = [{ name: rx }, { sku: rx }, { quality: rx }, { description: rx }];
  }
  if (category) filter.categoryId = assertId(category);
  if (['active', 'inactive'].includes(status)) filter.status = status;
  if (priceVisibility === 'visible') filter.showPrice = true;
  if (priceVisibility === 'hidden') filter.showPrice = false;

  const sortField = SORTS[str(req.query.sort)] || 'createdAt';
  const dir = str(req.query.order) === 'asc' ? 1 : -1;

  const [items, total] = await Promise.all([
    Product.find(filter).populate('categoryId', 'name slug').sort({ [sortField]: dir, _id: dir }).collation({ locale: 'en' }).skip(skip).limit(limit).lean(),
    Product.countDocuments(filter),
  ]);
  res.json({ products: items.map(withThumb), pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 } });
};

export const getProduct = async (req, res) => {
  const product = await Product.findById(assertId(req.params.id)).populate('categoryId', 'name slug').lean();
  if (!product) throw notFound('Product not found');
  res.json({ product: withThumb(product) });
};

export const listQualities = async (_req, res) => {
  const qualities = (await Product.distinct('quality')).filter(Boolean).sort();
  res.json({ qualities });
};

export const createProduct = async (req, res) => {
  const data = await normalize(req.body);
  data.image = parseImage(req.body.image) ?? null;
  data.slug = await uniqueSlug(Product, data.name || '');
  const product = await Product.create(data);
  res.status(201).json({ product });
};

export const updateProduct = async (req, res) => {
  const product = await Product.findById(assertId(req.params.id));
  if (!product) throw notFound('Product not found');
  const oldImage = product.image;
  const data = await normalize(req.body);
  const image = parseImage(req.body.image);
  if (image !== undefined) data.image = image;
  if (data.name && data.name !== product.name) data.slug = await uniqueSlug(Product, data.name, product._id);
  if ('sku' in req.body && data.sku === undefined) product.sku = undefined;
  product.set(data);
  await product.save();
  if (image !== undefined) cleanupReplacedImage(oldImage, product.image);
  res.json({ product });
};

export const deleteProduct = async (req, res) => {
  const product = await Product.findByIdAndDelete(assertId(req.params.id));
  if (!product) throw notFound('Product not found');
  cleanupReplacedImage(product.image, null);
  res.json({ message: 'Product deleted' });
};

export const setPriceVisibility = async (req, res) => {
  if (typeof req.body?.showPrice !== 'boolean') throw badRequest('showPrice must be true or false');
  const product = await Product.findByIdAndUpdate(assertId(req.params.id), { showPrice: req.body.showPrice }, { new: true });
  if (!product) throw notFound('Product not found');
  res.json({ product });
};

export const setStatus = async (req, res) => {
  if (!['active', 'inactive'].includes(req.body?.status)) throw badRequest('status must be "active" or "inactive"');
  const product = await Product.findByIdAndUpdate(assertId(req.params.id), { status: req.body.status }, { new: true });
  if (!product) throw notFound('Product not found');
  res.json({ product });
};
