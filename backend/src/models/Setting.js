import mongoose from 'mongoose';

/** Singleton document holding business details shown on the public catalogue. */
const settingSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'site', unique: true },
    businessName: { type: String, trim: true, maxlength: 100, default: 'GM SPARELINK' },
    tagline: { type: String, trim: true, maxlength: 160, default: 'Quality spare parts catalogue' },
    whatsappNumber: { type: String, trim: true, maxlength: 20, default: '', match: /^[+\d\s()-]*$/ },
    phone: { type: String, trim: true, maxlength: 20, default: '' },
    email: { type: String, trim: true, maxlength: 120, default: '' },
    address: { type: String, trim: true, maxlength: 300, default: '' },
    siteUrl: { type: String, trim: true, maxlength: 200, default: '' },
  },
  { timestamps: true }
);

settingSchema.statics.get = async function () {
  return (await this.findOne({ key: 'site' })) || this.create({ key: 'site' });
};

export const PUBLIC_SETTING_FIELDS = ['businessName', 'tagline', 'whatsappNumber', 'phone', 'email', 'address'];

export const Setting = mongoose.model('Setting', settingSchema);
