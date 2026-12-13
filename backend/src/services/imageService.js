import crypto from 'node:crypto';
import { cloudinary, cloudinaryEnabled, cloudinaryMissing } from '../config/cloudinary.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

export const ensureCloudinary = () => {
  if (!cloudinaryEnabled) throw new ApiError(503, `Image uploads are not configured. Missing on the server: ${cloudinaryMissing.join(', ')}`);
};

/**
 * Upload a buffer; Cloudinary caps the stored original at 2000px.
 * We set the full public_id ourselves (instead of `folder`) so the id always starts with our folder
 * prefix, in both "fixed" and "dynamic" folder-mode accounts. isOwnPublicId relies on that prefix.
 */
export const uploadBuffer = (buffer, subfolder = 'products') => {
  ensureCloudinary();
  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        {
          public_id: `${env.cloudinary.folder}/${subfolder}/${crypto.randomUUID()}`,
          overwrite: false,
          resource_type: 'image',
          allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'avif'],
          transformation: [{ width: 2000, height: 2000, crop: 'limit' }],
        },
        (err, result) => (err ? reject(new ApiError(502, `Image upload failed: ${describeError(err)}`)) : resolve({ url: result.secure_url, publicId: result.public_id }))
      )
      .end(buffer);
  });
};

/** Best effort: a failed delete must never break the main operation. */
export const deleteImage = async (publicId) => {
  if (!publicId || !cloudinaryEnabled) return;
  try {
    await cloudinary.uploader.destroy(publicId, { invalidate: true });
  } catch (err) {
    console.error(`Cloudinary delete failed for ${publicId}:`, err.message);
  }
};

export const isOwnPublicId = (publicId) => typeof publicId === 'string' && publicId.startsWith(`${env.cloudinary.folder}/`);

/** Delivery URLs with auto format/quality and responsive width. */
export const optimizedImage = (image, width = 800) => {
  if (!image?.url) return null;
  if (!cloudinaryEnabled || !image.publicId) return { url: image.url, thumb: image.url };
  const build = (w) => cloudinary.url(image.publicId, { secure: true, transformation: [{ width: w, crop: 'limit', fetch_format: 'auto', quality: 'auto' }] });
  return { url: build(width), thumb: build(320) };
};

/** Turn Cloudinary errors into something an admin can act on. */
export const describeError = (err) => {
  const msg = err?.message || String(err);
  if (/cloud_name|Invalid cloud/i.test(msg)) return 'Wrong CLOUDINARY_CLOUD_NAME';
  if (/api_key/i.test(msg)) return 'Wrong CLOUDINARY_API_KEY';
  if (/signature/i.test(msg)) return 'Wrong CLOUDINARY_API_SECRET';
  return msg;
};

/** Live credential check used by Settings -> "Test connection". */
export const testConnection = async () => {
  ensureCloudinary();
  try {
    await cloudinary.api.ping();
    return { ok: true, message: 'Cloudinary connected' };
  } catch (err) {
    return { ok: false, message: describeError(err.error || err) };
  }
};
