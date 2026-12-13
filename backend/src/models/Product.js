import mongoose from 'mongoose';
import { imageSchema } from './image.js';

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 150 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, trim: true, maxlength: 5000, default: '' },
    quality: { type: String, trim: true, maxlength: 60, default: '' },
    rate: { type: Number, min: 0, max: 1e9, default: null },
    showPrice: { type: Boolean, default: false },
    sku: { type: String, trim: true, uppercase: true, maxlength: 60 },
    image: { type: imageSchema, default: null },
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  },
  { timestamps: true }
);

productSchema.index({ status: 1, categoryId: 1, createdAt: -1 });
// SKU is optional, but unique when present.
productSchema.index({ sku: 1 }, { unique: true, partialFilterExpression: { sku: { $type: 'string' } } });

export const Product = mongoose.model('Product', productSchema);
