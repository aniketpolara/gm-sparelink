import { v2 as cloudinary } from 'cloudinary';
import { env } from './env.js';

/**
 * Configure from either CLOUDINARY_URL (cloudinary://KEY:SECRET@CLOUD_NAME, copy it from the
 * Cloudinary dashboard) or the three separate CLOUDINARY_* variables.
 */
const fromUrl = (() => {
  const m = /^cloudinary:\/\/([^:]+):([^@]+)@(.+)$/.exec(process.env.CLOUDINARY_URL || '');
  return m ? { apiKey: m[1], apiSecret: m[2], cloudName: m[3] } : {};
})();
const cloudName = env.cloudinary.cloudName || fromUrl.cloudName;
const apiKey = env.cloudinary.apiKey || fromUrl.apiKey;
const apiSecret = env.cloudinary.apiSecret || fromUrl.apiSecret;

export const cloudinaryEnabled = Boolean(cloudName && apiKey && apiSecret);
export const cloudinaryMissing = [!cloudName && 'CLOUDINARY_CLOUD_NAME', !apiKey && 'CLOUDINARY_API_KEY', !apiSecret && 'CLOUDINARY_API_SECRET'].filter(Boolean);

if (cloudinaryEnabled) {
  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret, secure: true });
}

export { cloudinary };
