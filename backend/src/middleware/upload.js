import multer from 'multer';
import { env } from '../config/env.js';
import { badRequest } from '../utils/ApiError.js';

const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

export const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.maxUploadMb * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) =>
    ALLOWED.has(file.mimetype) ? cb(null, true) : cb(badRequest('Only JPG, PNG, WEBP or AVIF images are allowed')),
}).single('image');

/** Magic-byte check so a renamed non-image can't slip through on its mimetype alone. */
export const verifyImageBytes = (req, _res, next) => {
  const b = req.file?.buffer;
  if (!b) throw badRequest('No image file provided (field name: "image")');
  const hex = b.subarray(0, 12).toString('hex');
  const ok =
    hex.startsWith('ffd8ff') || // jpeg
    hex.startsWith('89504e47') || // png
    (hex.startsWith('52494646') && hex.slice(16, 24) === '57454250') || // webp
    hex.slice(8, 24) === '6674797061766966'; // avif (ftypavif)
  if (!ok) throw badRequest('File content is not a valid image');
  next();
};
