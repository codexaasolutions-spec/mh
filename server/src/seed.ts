import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { Admin, Category, Deal, Product, Settings } from './models';
import { categories, categoryImages, dealImage, deals, heroBanner, productImages, products, settings } from './data';
import { slugify } from './util';

// Safe by default: if the database already has a menu, the catalog is left untouched (no data loss on a live site)
// and only the admin account is created/updated. `npm run seed:reset` wipes and re-creates the menu on purpose.
const RESET = process.argv.includes('--reset');

async function seedCatalog() {
  await Promise.all([Category.deleteMany({}), Product.deleteMany({}), Deal.deleteMany({})]);
  const cats: Record<string, any> = {};
  for (const [i, [name, slug]] of categories.entries()) cats[slug] = await Category.create({ name, slug, order: i, image: categoryImages[slug] || '' });
  const used = new Set<string>();
  for (const [i, p] of products.entries()) {
    let slug = slugify(p.n + (p.c.includes('pizza') ? '-' + p.c : '')); while (used.has(slug)) slug += '-x'; used.add(slug);
    const priceMissing = p.v ? p.v.some(x => x[1] == null) : p.p == null;
    await Product.create({
      name: p.n, slug, category: cats[p.c]._id, description: p.d || '', basePrice: p.v ? null : p.p ?? null,
      variants: (p.v || []).map(([label, price]) => ({ label, price })), images: productImages[p.n] ? [productImages[p.n]] : [], featured: !!p.f, popular: !!p.pop,
      needsPriceConfig: priceMissing, needsReview: !!p.review, isAvailable: !p.review, note: p.note || '', order: i,
    });
  }
  for (const [i, [name, label, price, items]] of deals.entries())
    await Deal.create({ name, slug: slugify(name), label, price, items: items.map(([n, qty]) => ({ name: n, qty })), images: [dealImage(i)], order: i,
      description: `Includes: ${items.map(([n, q]) => `${q} × ${n}`).join(', ')}.` });
  await Settings.findOneAndUpdate({ key: 'main' }, { ...settings, banners: [heroBanner] }, { upsert: true });
  console.log(`Seeded ${products.length} products, ${deals.length} deals, ${categories.length} categories.`);
}

(async () => {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/mh-foods');
  const existing = await Product.countDocuments() + await Deal.countDocuments() + await Category.countDocuments();
  if (!existing || RESET) await seedCatalog();
  else console.log(`Menu already in the database (${existing} records): left unchanged. Use "npm run seed:reset" only if you really want to wipe and re-create it.`);
  const email = process.env.ADMIN_EMAIL, pw = process.env.ADMIN_PASSWORD;
  if (email && pw && pw.length >= 10) {
    await Admin.findOneAndUpdate({ email: email.toLowerCase() }, { passwordHash: await bcrypt.hash(pw, 12) }, { upsert: true });
    console.log('Admin ready:', email);
  } else console.warn('ADMIN_EMAIL / ADMIN_PASSWORD (min 10 chars) not set: no admin created.');
  process.exit(0);
})();
