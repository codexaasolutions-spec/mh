import { Router, Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { z } from 'zod';
import { v2 as cloudinary } from 'cloudinary';
import { Admin, Category, Deal, Order, Product, Settings } from './models';
import { slugify } from './util';

export const api = Router();
const wrap = (fn: any) => (req: Request, res: Response, next: NextFunction) => Promise.resolve(fn(req, res, next)).catch(next);
const secret = () => { if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET missing'); return process.env.JWT_SECRET; };

// ---------- auth ----------
const requireAdmin = (req: any, res: Response, next: NextFunction) => {
  try { const t = (req.headers.authorization || '').replace('Bearer ', ''); req.admin = jwt.verify(t, secret()); next(); }
  catch { res.status(401).json({ error: 'Not authorised' }); }
};
api.post('/auth/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 10 }), wrap(async (req: Request, res: Response) => {
  const b = z.object({ email: z.string().email(), password: z.string().min(1) }).safeParse(req.body);
  if (!b.success) return res.status(400).json({ error: 'Invalid input' });
  const a = await Admin.findOne({ email: b.data.email.toLowerCase() });
  if (!a || !(await bcrypt.compare(b.data.password, a.passwordHash))) return res.status(401).json({ error: 'Wrong email or password' });
  res.json({ token: jwt.sign({ id: a.id, email: a.email }, secret(), { expiresIn: '8h' }) });
}));

// ---------- public catalog ----------
api.get('/settings', wrap(async (_: Request, res: Response) => res.json(await Settings.findOne({ key: 'main' }))));
api.get('/categories', wrap(async (_: Request, res: Response) => res.json(await Category.find().sort('order'))));
api.get('/products', wrap(async (req: Request, res: Response) => {
  const { category, search, sort, available, featured, popular } = req.query as any;
  const q: any = { needsReview: { $ne: true } };
  if (category) { const c = await Category.findOne({ slug: String(category) }); q.category = c?._id; }
  if (search) q.name = { $regex: String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  if (available === 'true') q.isAvailable = true;
  if (featured === 'true') q.featured = true;
  if (popular === 'true') q.popular = true;
  let list: any[] = await Product.find(q).populate('category').sort('order').lean();
  const price = (p: any) => p.variants?.length ? Math.min(...p.variants.map((v: any) => v.price ?? Infinity)) : p.basePrice ?? Infinity;
  if (sort === 'price_asc') list.sort((a, b) => price(a) - price(b));
  if (sort === 'price_desc') list.sort((a, b) => price(b) - price(a));
  res.json(list);
}));
api.get('/products/:slug', wrap(async (req: Request, res: Response) => {
  const p: any = await Product.findOne({ slug: req.params.slug, needsReview: { $ne: true } }).populate('category').lean();
  if (!p) return res.status(404).json({ error: 'Not found' });
  const related = await Product.find({ category: p.category._id, _id: { $ne: p._id }, needsReview: { $ne: true } }).limit(4).lean();
  res.json({ ...p, related });
}));
api.get('/deals', wrap(async (_: Request, res: Response) => res.json(await Deal.find().sort('order'))));

// ---------- orders ----------
const orderSchema = z.object({
  customer: z.object({ name: z.string().min(2).max(80), phone: z.string().regex(/^[0-9+\-\s]{10,16}$/), address: z.string().max(300).optional().default('') }),
  type: z.enum(['delivery', 'pickup']), payment: z.enum(['cod', 'cop']), notes: z.string().max(500).optional().default(''),
  items: z.array(z.object({ kind: z.enum(['product', 'deal']), id: z.string(), variant: z.string().optional(), extras: z.array(z.string()).optional().default([]), qty: z.number().int().min(1).max(50) })).min(1).max(40),
});
api.post('/orders', rateLimit({ windowMs: 10 * 60 * 1000, limit: 30 }), wrap(async (req: Request, res: Response) => {
  const b = orderSchema.safeParse(req.body);
  if (!b.success) return res.status(400).json({ error: 'Please check your details', details: b.error.flatten() });
  const d = b.data;
  if (d.type === 'delivery' && d.customer.address.trim().length < 5) return res.status(400).json({ error: 'Delivery address is required' });
  if (d.type === 'delivery' && d.payment !== 'cod') return res.status(400).json({ error: 'Delivery orders use Cash on Delivery' });
  if (d.type === 'pickup' && d.payment !== 'cop') return res.status(400).json({ error: 'Pickup orders use Cash on Pickup' });
  const items: any[] = [];
  for (const it of d.items) { // prices are ALWAYS computed from the database, never trusted from the client
    if (it.kind === 'deal') {
      const deal = await Deal.findById(it.id).catch(() => null);
      if (!deal || !deal.isAvailable) return res.status(400).json({ error: 'A deal in your cart is unavailable' });
      items.push({ kind: 'deal', refId: deal.id, name: `${deal.name}${deal.label ? ' (' + deal.label + ')' : ''}`, qty: it.qty, unitPrice: deal.price, extras: [] });
    } else {
      const p: any = await Product.findById(it.id).catch(() => null);
      if (!p || !p.isAvailable) return res.status(400).json({ error: 'An item in your cart is unavailable' });
      let unit: number | null | undefined = p.basePrice;
      if (p.variants.length) { const v = p.variants.find((x: any) => x.label === it.variant); if (!v) return res.status(400).json({ error: `Choose a size for ${p.name}` }); unit = v.price; }
      if (unit == null) return res.status(400).json({ error: `${p.name} has no price yet` });
      unit = Math.round(unit * (1 - (p.discountPercent || 0) / 100));
      for (const e of it.extras) { const ex = p.extras.find((x: any) => x.name === e); if (!ex) return res.status(400).json({ error: 'Invalid extra' }); unit += ex.price || 0; }
      items.push({ kind: 'product', refId: p.id, name: p.name, variant: it.variant, extras: it.extras, qty: it.qty, unitPrice: unit });
    }
  }
  const s: any = await Settings.findOne({ key: 'main' });
  const subtotal = items.reduce((t, i) => t + i.unitPrice * i.qty, 0);
  const free = s?.freeDeliveryOver > 0 && subtotal >= s.freeDeliveryOver;
  const deliveryCharge = d.type === 'delivery' && !free ? s?.deliveryCharge || 0 : 0;
  const orderNumber = 'MH-' + Date.now().toString(36).toUpperCase() + crypto.randomBytes(2).toString('hex').toUpperCase();
  const o = await Order.create({ orderNumber, customer: d.customer, type: d.type, payment: d.payment, notes: d.notes, items, subtotal, deliveryCharge, total: subtotal + deliveryCharge });
  res.status(201).json(o);
}));
api.get('/orders/track', wrap(async (req: Request, res: Response) => {
  const { orderNumber, phone } = req.query as any;
  const o = await Order.findOne({ orderNumber: String(orderNumber || '').toUpperCase().trim(), 'customer.phone': String(phone || '').trim() });
  if (!o) return res.status(404).json({ error: 'No order found for that number and phone' });
  res.json({ orderNumber: o.orderNumber, status: o.status, total: o.total, type: o.type, items: o.items, createdAt: (o as any).createdAt });
}));

// ---------- uploads ----------
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: (_, f, cb) => cb(null, /^image\/(png|jpe?g|webp|gif)$/.test(f.mimetype)) });
const cloudOn = () => !!(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);
api.post('/admin/upload', requireAdmin, upload.single('image'), wrap(async (req: any, res: Response) => {
  if (!req.file) return res.status(400).json({ error: 'Choose a PNG, JPG, WEBP or GIF under 5 MB' });
  if (cloudOn()) {
    cloudinary.config({ cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET });
    const url: string = await new Promise((ok, no) => cloudinary.uploader.upload_stream({ folder: 'mh-foods' }, (e, r) => (e || !r ? no(e) : ok(r.secure_url))).end(req.file.buffer));
    return res.json({ url });
  }
  const dir = path.resolve('uploads'); fs.mkdirSync(dir, { recursive: true });
  const name = crypto.randomBytes(8).toString('hex') + path.extname(req.file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '');
  fs.writeFileSync(path.join(dir, name), req.file.buffer);
  res.json({ url: '/uploads/' + name });
}));

// ---------- admin CRUD ----------
const admin = Router(); admin.use(requireAdmin); api.use('/admin', admin);
function crud(name: string, M: any, populate = '') {
  admin.get(`/${name}`, wrap(async (_: Request, res: Response) => res.json(await M.find().populate(populate).sort('order'))));
  admin.post(`/${name}`, wrap(async (req: Request, res: Response) => {
    const body = { ...req.body }; delete body._id;
    let slug = slugify(body.name || ''); if (!slug) return res.status(400).json({ error: 'Name is required' });
    while (await M.exists({ slug })) slug += '-' + crypto.randomBytes(1).toString('hex');
    res.status(201).json(await M.create({ ...body, slug }));
  }));
  admin.put(`/${name}/:id`, wrap(async (req: Request, res: Response) => {
    const body = { ...req.body }; delete body._id; delete body.slug;
    const r = await M.findByIdAndUpdate(req.params.id, body, { new: true, runValidators: true });
    r ? res.json(r) : res.status(404).json({ error: 'Not found' });
  }));
  admin.delete(`/${name}/:id`, wrap(async (req: Request, res: Response) => { await M.findByIdAndDelete(req.params.id); res.json({ ok: true }); }));
}
admin.delete('/categories/:id', wrap(async (req: Request, res: Response) => {
  if (await Product.exists({ category: req.params.id })) return res.status(400).json({ error: 'Move or delete this category’s products first' });
  await Category.findByIdAndDelete(req.params.id); res.json({ ok: true });
}));
crud('products', Product, 'category'); crud('deals', Deal); crud('categories', Category);
admin.get('/orders', wrap(async (req: Request, res: Response) => {
  const { status, q } = req.query as any; const f: any = {};
  if (status) f.status = status;
  if (q) { const r = { $regex: String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' }; f.$or = [{ orderNumber: r }, { 'customer.name': r }, { 'customer.phone': r }]; }
  res.json(await Order.find(f).sort('-createdAt').limit(300));
}));
admin.put('/orders/:id/status', wrap(async (req: Request, res: Response) => {
  const s = z.enum(['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'cancelled']).safeParse(req.body.status);
  if (!s.success) return res.status(400).json({ error: 'Invalid status' });
  res.json(await Order.findByIdAndUpdate(req.params.id, { status: s.data }, { new: true }));
}));
admin.put('/settings', wrap(async (req: Request, res: Response) => { const b = { ...req.body }; delete b._id; delete b.key; res.json(await Settings.findOneAndUpdate({ key: 'main' }, b, { new: true, upsert: true })); }));
admin.get('/stats', wrap(async (_: Request, res: Response) => {
  const [orders, products, available, recent, top] = await Promise.all([
    Order.find({ status: { $ne: 'cancelled' } }, 'total status'), Product.countDocuments(), Product.countDocuments({ isAvailable: true }),
    Order.find().sort('-createdAt').limit(8),
    Order.aggregate([{ $match: { status: { $ne: 'cancelled' } } }, { $unwind: '$items' }, { $group: { _id: '$items.name', qty: { $sum: '$items.qty' } } }, { $sort: { qty: -1 } }, { $limit: 5 }]),
  ]);
  res.json({ totalOrders: await Order.countDocuments(), revenue: orders.reduce((t, o: any) => t + o.total, 0), pending: orders.filter((o: any) => o.status === 'pending').length,
    completed: orders.filter((o: any) => o.status === 'delivered').length, products, available, recent, top });
}));
