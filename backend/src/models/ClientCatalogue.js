import mongoose from 'mongoose';
import crypto from 'node:crypto';

export const generateToken = () => crypto.randomBytes(24).toString('base64url'); // 192 bits

const clientCatalogueSchema = new mongoose.Schema(
  {
    clientName: { type: String, required: true, trim: true, maxlength: 100 },
    companyName: { type: String, trim: true, maxlength: 120, default: '' },
    contactNumber: { type: String, trim: true, maxlength: 20, default: '', match: /^[+\d\s()-]*$/ },
    token: { type: String, required: true, unique: true, default: generateToken },
    showPrices: { type: Boolean, default: true },
    expiresAt: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
    lastAccessedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

clientCatalogueSchema.methods.isUsable = function () {
  return this.isActive && (!this.expiresAt || this.expiresAt > new Date());
};

export const ClientCatalogue = mongoose.model('ClientCatalogue', clientCatalogueSchema);
