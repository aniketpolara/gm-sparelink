import mongoose from 'mongoose';

/** Embedded Cloudinary image reference. */
export const imageSchema = new mongoose.Schema(
  { url: { type: String, required: true }, publicId: { type: String, required: true } },
  { _id: false }
);
