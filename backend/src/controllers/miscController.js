import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { ClientCatalogue } from '../models/ClientCatalogue.js';
import { Setting } from '../models/Setting.js';
import { uploadBuffer, deleteImage, isOwnPublicId } from '../services/imageService.js';
import { ApiError, badRequest } from '../utils/ApiError.js';
import { pick } from '../utils/helpers.js';
import { cloudinaryEnabled } from '../config/cloudinary.js';

/* ---------- Dashboard ---------- */
export const getStats = async (_req, res) => {
  const now = new Date();
  const [total, active, categories, visible, activeLinks, recent] = await Promise.all([
    Product.countDocuments(),
    Product.countDocuments({ status: 'active' }),
    Category.countDocuments(),
    Product.countDocuments({ showPrice: true }),
    ClientCatalogue.countDocuments({ isActive: true, $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] }),
    Product.find().sort({ updatedAt: -1 }).limit(6).populate('categoryId', 'name').lean(),
  ]);
  res.json({
    stats: { totalProducts: total, activeProducts: active, inactiveProducts: total - active, totalCategories: categories, visiblePrices: visible, hiddenPrices: total - visible, activeClientLinks: activeLinks },
    recentProducts: recent,
  });
};

/* ---------- Upload ---------- */
export const uploadImageHandler = async (req, res) => {
  const folder = req.query.folder === 'categories' ? 'categories' : 'products';
  const image = await uploadBuffer(req.file.buffer, folder);
  res.status(201).json({ image });
};

/** Deletes an uploaded-but-unsaved image. Refuses assets referenced by any product/category. */
export const deleteUploadHandler = async (req, res) => {
  const publicId = req.params.publicId;
  if (!isOwnPublicId(publicId)) throw badRequest('Invalid image id');
  const inUse = (await Product.exists({ 'image.publicId': publicId })) || (await Category.exists({ 'image.publicId': publicId }));
  if (inUse) throw new ApiError(409, 'Image is in use and cannot be deleted directly');
  await deleteImage(publicId);
  res.json({ message: 'Image deleted' });
};

/* ---------- Settings ---------- */
const SETTING_FIELDS = ['businessName', 'tagline', 'whatsappNumber', 'phone', 'email', 'address', 'siteUrl'];

export const getSettings = async (_req, res) => {
  res.json({ settings: await Setting.get(), cloudinaryEnabled });
};

export const updateSettings = async (req, res) => {
  const data = pick(req.body, SETTING_FIELDS);
  if (data.siteUrl && !/^https?:\/\/[^\s]+$/.test(data.siteUrl)) throw badRequest('Site URL must start with http:// or https://');
  if (data.siteUrl) data.siteUrl = data.siteUrl.replace(/\/+$/, '');
  const settings = await Setting.get();
  settings.set(data);
  await settings.save();
  res.json({ settings, cloudinaryEnabled });
};
