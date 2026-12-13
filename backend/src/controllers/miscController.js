import { one, q } from '../config/db.js';
import { mapProduct, mapSettings, PRODUCT_SELECT } from '../models/index.js';
import { uploadBuffer, deleteImage, isOwnPublicId, testConnection } from '../services/imageService.js';
import { ApiError, badRequest } from '../utils/ApiError.js';
import { buildSet } from '../utils/helpers.js';
import { PHONE, validate } from '../utils/validate.js';
import { cloudinaryEnabled, cloudinaryMissing } from '../config/cloudinary.js';

/* ---------- Dashboard ---------- */
export const getStats = async (_req, res) => {
  const [counts, recent] = await Promise.all([
    one(`SELECT
        (SELECT COUNT(*) FROM products) AS total,
        (SELECT COUNT(*) FROM products WHERE status = 'active') AS active,
        (SELECT COUNT(*) FROM categories) AS categories,
        (SELECT COUNT(*) FROM products WHERE show_price = 1) AS visible,
        (SELECT COUNT(*) FROM client_catalogues WHERE is_active = 1 AND (expires_at IS NULL OR expires_at > ?)) AS links`, [new Date()]),
    q(`${PRODUCT_SELECT} ORDER BY p.updated_at DESC, p.id DESC LIMIT 6`),
  ]);
  const n = Object.fromEntries(Object.entries(counts).map(([k, v]) => [k, Number(v)]));
  res.json({
    stats: {
      totalProducts: n.total, activeProducts: n.active, inactiveProducts: n.total - n.active, totalCategories: n.categories,
      visiblePrices: n.visible, hiddenPrices: n.total - n.visible, activeClientLinks: n.links,
    },
    recentProducts: recent.map(mapProduct),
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
  const inUse = await one('SELECT 1 FROM products WHERE image_public_id = ? UNION SELECT 1 FROM categories WHERE image_public_id = ? LIMIT 1', [publicId, publicId]);
  if (inUse) throw new ApiError(409, 'Image is in use and cannot be deleted directly');
  await deleteImage(publicId);
  res.json({ message: 'Image deleted' });
};

/* ---------- Settings ---------- */
const SCHEMA = {
  businessName: { type: 'string', max: 100, label: 'Business name' },
  tagline: { type: 'string', max: 160, label: 'Tagline' },
  whatsappNumber: { type: 'string', max: 20, pattern: PHONE, label: 'WhatsApp number' },
  phone: { type: 'string', max: 20, pattern: PHONE, label: 'Phone' },
  email: { type: 'string', max: 120, pattern: /^(\S+@\S+\.\S+)?$/, label: 'Email' },
  address: { type: 'string', max: 300, label: 'Address' },
  siteUrl: { type: 'string', max: 200, pattern: /^(https?:\/\/\S+)?$/, label: 'Website URL' },
};
const COLUMNS = { businessName: 'business_name', tagline: 'tagline', whatsappNumber: 'whatsapp_number', phone: 'phone', email: 'email', address: 'address', siteUrl: 'site_url' };

const getRow = async () => mapSettings(await one('SELECT * FROM settings WHERE id = 1'));

export const getSettings = async (_req, res) => res.json({ settings: await getRow(), cloudinaryEnabled, cloudinaryMissing });

export const testCloudinary = async (_req, res) => res.json(await testConnection());

export const updateSettings = async (req, res) => {
  const data = validate(req.body, SCHEMA, { partial: true });
  if (data.siteUrl) data.siteUrl = data.siteUrl.replace(/\/+$/, '');
  const { sql, params } = buildSet(data, COLUMNS);
  if (sql) await q(`UPDATE settings SET ${sql} WHERE id = 1`, params);
  res.json({ settings: await getRow(), cloudinaryEnabled, cloudinaryMissing });
};
