import { Router, Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import crypto from 'crypto';
import { z } from 'zod';
import { v2 as cloudinary } from 'cloudinary';
import { Admin, Category, Deal, Media, Order, Product, Settings } from './models';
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
// Storage order: Cloudinary (if configured) -> MongoDB (default, survives redeploys).
// Old files under /uploads keep working; nothing new is written to the local disk.
const MAX = 5 * 1024 * 1024;
const IMG = /^image\/(png|jpe?g|webp|gif)$/;
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX }, fileFilter: (_, f, cb) => cb(null, IMG.test(f.mimetype)) });
const cloudOn = () => !!(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);
async function store(buf: Buffer, contentType: string, source = ''): Promise<string> {
  if (cloudOn()) {
    cloudinary.config({ cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET });
    return new Promise((ok, no) => cloudinary.uploader.upload_stream({ folder: 'mh-foods' }, (e, r) => (e || !r ? no(e) : ok(r.secure_url))).end(buf));
  }
  const m = await Media.create({ data: buf, contentType, size: buf.length, source });
  return '/api/media/' + m.id;
}
api.post('/admin/upload', requireAdmin, upload.single('image'), wrap(async (req: any, res: Response) => {
  if (!req.file) return res.status(400).json({ error: 'Choose a PNG, JPG, WEBP or GIF under 5 MB' });
  res.json({ url: await store(req.file.buffer, req.file.mimetype) });
}));
// Admin pastes an image link: the server downloads it once and keeps its own copy, so a dead link later can't break the menu.
const privateHost = (h: string) => /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.|\[?::1\]?$|\[?f[cd])/i.test(h) || h.endsWith('.local') || h.endsWith('.internal');
api.post('/admin/upload-url', requireAdmin, wrap(async (req: Request, res: Response) => {
  const b = z.object({ url: z.string().url().max(2000) }).safeParse(req.body);
  if (!b.success) return res.status(400).json({ error: 'Paste a full image link starting with https://' });
  const u = new URL(b.data.url);
  if (u.protocol !== 'https:' || privateHost(u.hostname)) return res.status(400).json({ error: 'Only public https:// image links are allowed' });
  let r: globalThis.Response;
  try { r = await fetch(u, { redirect: 'follow', signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'Mozilla/5.0 (image import)' } }); }
  catch { return res.status(400).json({ error: 'Could not download that link. Check it opens in your browser.' }); }
  const type = (r.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (!r.ok || !IMG.test(type)) return res.status(400).json({ error: 'That link is not a PNG, JPG, WEBP or GIF image. Right-click the picture and use "Copy image address".' });
  if (Number(r.headers.get('content-length') || 0) > MAX) return res.status(400).json({ error: 'Image is larger than 5 MB' });
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length > MAX) return res.status(400).json({ error: 'Image is larger than 5 MB' });
  res.json({ url: await store(buf, type, u.href) });
}));
/** Public image route. Registered in index.ts before the API rate limiter (a menu page loads many images). */
export const serveMedia = wrap(async (req: Request, res: Response) => {
  const m: any = /^[a-f0-9]{24}$/.test(req.params.id) ? await Media.findById(req.params.id).lean() : null;
  if (!m) return res.status(404).end();
  res.set({ 'Content-Type': m.contentType, 'Cache-Control': 'public, max-age=31536000, immutable', 'Content-Length': String(m.data.buffer?.length ?? m.data.length) });
  res.end(Buffer.from(m.data.buffer ?? m.data));
});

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
