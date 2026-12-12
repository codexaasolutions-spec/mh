import mongoose, { Schema } from 'mongoose';
const opt = { timestamps: true };

export const Category = mongoose.model('Category', new Schema({
  name: { type: String, required: true }, slug: { type: String, required: true, unique: true },
  image: { type: String, default: '' }, order: { type: Number, default: 0 },
}, opt));

const variant = new Schema({ label: String, price: { type: Number, min: 0 } }, { _id: false });
const extra = new Schema({ name: String, price: { type: Number, min: 0 } }, { _id: false });

export const Product = mongoose.model('Product', new Schema({
  name: { type: String, required: true }, slug: { type: String, required: true, unique: true },
  category: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
  description: { type: String, default: '' }, ingredients: [String],
  images: [String],
  basePrice: { type: Number, default: null },           // null => admin must configure
  variants: [variant], extras: [extra],
  discountPercent: { type: Number, default: 0, min: 0, max: 100 },
  isAvailable: { type: Boolean, default: true }, featured: { type: Boolean, default: false },
  popular: { type: Boolean, default: false }, isNewArrival: { type: Boolean, default: false },
  needsPriceConfig: { type: Boolean, default: false },  // price not on supplied menu
  needsReview: { type: Boolean, default: false },       // name/price unclear on supplied menu
  note: { type: String, default: '' }, order: { type: Number, default: 0 },
}, opt));

export const Deal = mongoose.model('Deal', new Schema({
  name: { type: String, required: true }, slug: { type: String, required: true, unique: true },
  label: { type: String, default: '' }, description: { type: String, default: '' },
  price: { type: Number, required: true, min: 0 },
  items: [new Schema({ name: String, qty: { type: Number, default: 1 } }, { _id: false })],
  images: [String], isAvailable: { type: Boolean, default: true }, order: { type: Number, default: 0 },
}, opt));

export const Order = mongoose.model('Order', new Schema({
  orderNumber: { type: String, unique: true },
  customer: { name: String, phone: String, address: String },
  type: { type: String, enum: ['delivery', 'pickup'], required: true },
  payment: { type: String, enum: ['cod', 'cop'], required: true },
  notes: String,
  items: [new Schema({ kind: String, refId: String, name: String, variant: String, extras: [String], qty: Number, unitPrice: Number }, { _id: false })],
  subtotal: Number, deliveryCharge: Number, total: Number,
  status: { type: String, enum: ['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'cancelled'], default: 'pending' },
}, opt));

export const Admin = mongoose.model('Admin', new Schema({
  email: { type: String, required: true, unique: true }, passwordHash: { type: String, required: true },
}, opt));

export const Settings = mongoose.model('Settings', new Schema({
  key: { type: String, default: 'main', unique: true },
  name: String, logo: String, phone: String, whatsapp: String, complaintsPhone: String,
  address: String, hours: String, deliveryCharge: { type: Number, default: 0 },
  freeDeliveryOver: { type: Number, default: 0 },
  heroTitle: String, heroText: String, banners: [String], promo: String, gallery: [String],
  social: { facebook: String, instagram: String, tiktok: String },
  reviews: [new Schema({ name: String, text: String, rating: Number }, { _id: false })],
  mapEmbedUrl: String,
}, opt));

// Uploaded images live in MongoDB so they survive redeploys (hosts like Render/Railway wipe the local disk).
export const Media = mongoose.model('Media', new Schema({
  data: { type: Buffer, required: true }, contentType: { type: String, required: true }, size: Number, source: { type: String, default: '' },
}, opt));
