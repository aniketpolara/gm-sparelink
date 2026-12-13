import { cloudinary, cloudinaryEnabled } from '../config/cloudinary.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

export const ensureCloudinary = () => {
  if (!cloudinaryEnabled) throw new ApiError(503, 'Image uploads are not configured. Set CLOUDINARY_* env vars on the server.');
};

/** Upload a buffer; Cloudinary caps the stored original at 2000px. */
export const uploadBuffer = (buffer, subfolder = 'products') => {
  ensureCloudinary();
  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        {
          folder: `${env.cloudinary.folder}/${subfolder}`,
          resource_type: 'image',
          allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'avif'],
          transformation: [{ width: 2000, height: 2000, crop: 'limit' }],
        },
        (err, result) => (err ? reject(new ApiError(502, `Image upload failed: ${err.message}`)) : resolve({ url: result.secure_url, publicId: result.public_id }))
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
