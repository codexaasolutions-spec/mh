# MH Food's Sahiwal – Restaurant E-commerce

React + TypeScript + Vite (client) · Node + Express + TypeScript (server) · MongoDB + Mongoose · Cloudinary (optional).

## Structure
```
mh-foods/
├─ client/            React app (public site + /admin dashboard)
├─ server/            REST API, models, seed (server/src/data.ts = extracted menu)
└─ docs/              The original menu images used for extraction
```

## Setup
1. Install Node 18+ and MongoDB (local, or a free MongoDB Atlas URI).
2. `npm run install:all`
3. `cp server/.env.example server/.env` and edit: `MONGODB_URI`, a long random `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (10+ chars), optional Cloudinary keys.
4. `npm run seed`: on an empty database it creates the menu, deals, settings and your admin. If a menu already exists it is **left untouched** and only the admin account is created/updated (safe on the live site). `npm run seed:reset` deliberately wipes and re-creates the menu.
5. `npm run dev` starts the API and the website together (Ctrl+C stops both). `npm run dev:server` / `npm run dev:client` still work on their own. Open http://localhost:5173 and http://localhost:5173/admin.

## Menu extraction notes (please review in Admin → Products)
- Prices come only from the supplied menu. **No individual prices were derived from deals.**
- **Drinks (5 sizes) and Pound Cake have no individual price on the menu.** They are listed as "Price on request" and cannot be ordered until you set a price.
- **Wings, Hot Shots:** the menu shows two prices without size labels; they are seeded as Small/Large. Rename them in admin.
- **Sandwiches:** 5 of 7 names are illegible in the image. Prices were readable. They are seeded as hidden, flagged "needs review". Rename them, then tick Available.
- No ingredients are listed on the menu, so none were invented. No product photos were supplied: items show a branded "Photo coming soon" tile until you upload images.
- Deal contents (including "5 pieces wings") are exactly as printed on the deals poster.

## Production
- `npm run build`, then `npm start`. The server serves `client/dist` and the API on one port (set `NODE_ENV=production`, `CLIENT_ORIGIN` and `SITE_URL` to your domain).
- Host on Render/Railway/a VPS with MongoDB Atlas.
- **Photos survive every deploy.** Admin uploads (from a file, or pasted as an image link) are saved in MongoDB and served from `/api/media/<id>`; with Cloudinary keys set they go to Cloudinary instead. Nothing is written to the server's disk, so a redeploy or restart loses nothing. The menu photos from the posters ship with the code in `client/public/img/menu`.
- Big photos are resized in the browser (max 1600px) before upload to save database space (Atlas free tier = 512 MB).
- Never run `npm run seed:reset` against the live database.
- Put the site behind HTTPS.

## Security included
bcrypt password hashing, JWT-protected admin routes, zod validation, rate limits (stricter on login/orders), helmet, CORS allow-list, server-side price calculation on every order.

## Not included
Online payments (checkout is structured around `payment` so a gateway can be added), favourites, quick-view modal (the product page serves this role).
