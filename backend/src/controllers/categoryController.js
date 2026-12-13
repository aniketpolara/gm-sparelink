import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { ApiError, notFound } from '../utils/ApiError.js';
import { assertId, escapeRegex, pick, str, uniqueSlug } from '../utils/helpers.js';
import { parseImage, cleanupReplacedImage } from './imageInput.js';
import { optimizedImage } from '../services/imageService.js';

const FIELDS = ['name', 'description', 'status'];

export const listCategories = async (req, res) => {
  const filter = {};
  const q = str(req.query.q);
  const status = str(req.query.status);
  if (q) filter.name = { $regex: escapeRegex(q), $options: 'i' };
  if (['active', 'inactive'].includes(status)) filter.status = status;

  const [categories, counts] = await Promise.all([
    Category.find(filter).sort({ name: 1 }).collation({ locale: 'en' }).lean(),
    Product.aggregate([{ $group: { _id: '$categoryId', count: { $sum: 1 } } }]),
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
  res.json({
    categories: categories.map((c) => ({ ...c, thumb: optimizedImage(c.image, 200)?.thumb, productCount: countMap.get(String(c._id)) || 0 })),
  });
};

export const createCategory = async (req, res) => {
  const data = pick(req.body, FIELDS);
  data.image = parseImage(req.body.image) ?? null;
  data.slug = await uniqueSlug(Category, data.name || '');
  const category = await Category.create(data);
  res.status(201).json({ category });
};

export const updateCategory = async (req, res) => {
  const category = await Category.findById(assertId(req.params.id));
  if (!category) throw notFound('Category not found');
  const oldImage = category.image;
  const data = pick(req.body, FIELDS);
  const image = parseImage(req.body.image);
  if (image !== undefined) data.image = image;
  if (data.name && data.name !== category.name) data.slug = await uniqueSlug(Category, data.name, category._id);
  category.set(data);
  await category.save();
  if (image !== undefined) cleanupReplacedImage(oldImage, category.image);
  res.json({ category });
};

export const deleteCategory = async (req, res) => {
  const category = await Category.findById(assertId(req.params.id));
  if (!category) throw notFound('Category not found');
  const count = await Product.countDocuments({ categoryId: category._id });
  if (count) throw new ApiError(409, `Cannot delete: ${count} product(s) belong to this category. Move or delete them first.`);
  await category.deleteOne();
  cleanupReplacedImage(category.image, null);
  res.json({ message: 'Category deleted' });
};
