import { isOwnPublicId, deleteImage } from '../services/imageService.js';
import { badRequest } from '../utils/ApiError.js';

/** Validates an image reference coming from the admin client. undefined = unchanged, null = remove. */
export const parseImage = (img) => {
  if (img === undefined) return undefined;
  if (img === null || img === '') return null;
  if (typeof img !== 'object' || !isOwnPublicId(img.publicId) || !/^https:\/\/res\.cloudinary\.com\//.test(String(img.url))) {
    throw badRequest('Invalid image. Please upload the image again.');
  }
  return { url: String(img.url), publicId: String(img.publicId) };
};

/** After a successful save, remove the old Cloudinary asset if it was replaced or removed. */
export const cleanupReplacedImage = (oldImage, newImage) => {
  if (oldImage?.publicId && oldImage.publicId !== newImage?.publicId) deleteImage(oldImage.publicId);
};
