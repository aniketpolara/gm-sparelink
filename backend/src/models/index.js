/**
 * Row mappers: DB rows (snake_case) -> API objects (camelCase).
 * `_id` is kept as the id key so the API shape is identical to the original MongoDB version.
 */
import crypto from 'node:crypto';

const image = (r) => (r.image_url ? { url: r.image_url, publicId: r.image_public_id } : null);

export const mapUser = (r) => r && { _id: r.id, name: r.name, email: r.email, role: r.role, createdAt: r.created_at };

export const mapCategory = (r) =>
  r && {
    _id: r.id,
    name: r.name,
    slug: r.slug,
    description: r.description || '',
    image: image(r),
    status: r.status,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    ...(r.product_count !== undefined && { productCount: Number(r.product_count) }),
  };

/** Product row must come from PRODUCT_SELECT (joined with its category). */
export const PRODUCT_SELECT = `SELECT p.*, c.name AS category_name, c.slug AS category_slug, c.status AS category_status
  FROM products p JOIN categories c ON c.id = p.category_id`;

export const mapProduct = (r) =>
  r && {
    _id: r.id,
    name: r.name,
    slug: r.slug,
    description: r.description || '',
    quality: r.quality || '',
    rate: r.rate === null ? null : Number(r.rate),
    showPrice: Boolean(r.show_price),
    sku: r.sku || null,
    image: image(r),
    categoryId: { _id: r.category_id, name: r.category_name, slug: r.category_slug, status: r.category_status },
    status: r.status,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };

export const generateToken = () => crypto.randomBytes(24).toString('base64url'); // 192 bits

export const mapClientLink = (r) =>
  r && {
    _id: r.id,
    clientName: r.client_name,
    companyName: r.company_name,
    contactNumber: r.contact_number,
    token: r.token,
    showPrices: Boolean(r.show_prices),
    expiresAt: r.expires_at,
    isActive: Boolean(r.is_active),
    lastAccessedAt: r.last_accessed_at,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };

export const isLinkUsable = (link) => link.isActive && (!link.expiresAt || new Date(link.expiresAt) > new Date());

export const mapSettings = (r) => ({
  businessName: r.business_name,
  tagline: r.tagline,
  whatsappNumber: r.whatsapp_number,
  phone: r.phone,
  email: r.email,
  address: r.address,
  siteUrl: r.site_url,
});

export const PUBLIC_SETTING_FIELDS = ['businessName', 'tagline', 'whatsappNumber', 'phone', 'email', 'address'];
