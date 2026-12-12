import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { api, serveMedia } from './routes';
import { Deal, Product } from './models';

const app = express();
app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' }, contentSecurityPolicy: false }));
app.use(cors({ origin: (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',') }));
app.use(express.json({ limit: '1mb' }));
app.get('/api/media/:id', serveMedia); // images stored in MongoDB; cached by browsers for a year
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 600 }));
app.use('/uploads', express.static(path.resolve('uploads')));
app.use('/api', api);

app.get('/sitemap.xml', async (_req, res) => {
  const site = (process.env.SITE_URL || '').replace(/\/$/, '');
  const ps = await Product.find({ needsReview: { $ne: true } }, 'slug');
  const urls = ['', '/menu', '/deals', '/about', '/gallery', '/contact', ...ps.map(p => '/menu/' + p.slug)];
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${site}${u}</loc></url>`).join('')}</urlset>`);
});

// Production: serve the built React app from the same server
const dist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(dist)) { app.use(express.static(dist)); app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html'))); }

app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(err.status || 500).json({ error: process.env.NODE_ENV === 'production' ? 'Something went wrong' : err.message });
});

mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/mh-foods').then(() => {
  const port = Number(process.env.PORT || 4000);
  app.listen(port, () => console.log(`API on :${port}`));
}).catch(e => { console.error('MongoDB connection failed', e.message); process.exit(1); });
void Deal;
