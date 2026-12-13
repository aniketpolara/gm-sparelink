# GM SPARELINK – Catalogue Management System

Admin panel + public catalogue website for GM SPARELINK, with a **dual sharing system**: a public link with prices always hidden, and private per-client links with prices you control from the server.

```
gm-sparelink/
  backend/    Node.js · Express 5 · MySQL / MariaDB (mysql2) · Cloudinary · JWT
  frontend/   React 19 · Vite · Tailwind CSS v4 · React Router · Axios · Lucide
```

---

## 1. How price visibility works

```
Price shown  =  product.showPrice  AND  catalogue.showPrices
```

| Catalogue                         | `catalogue.showPrices`         |
|-----------------------------------|--------------------------------|
| Public `/catalogue`               | always `false`                 |
| Private `/catalogue/client/:token`| set per link by the admin      |
| Admin preview (private mode)      | `true` (admin only)            |

The rule is enforced **only on the backend**, in one place: `backend/src/services/catalogueSerializer.js`.
Each catalogue response goes through a whitelist serializer. When a price is not allowed, the `price` key is **left out of the JSON**, with no `0`, `null` or placeholder. The `rate` and `showPrice` fields and internal IDs are never sent to catalogue visitors. Catalogue endpoints can't sort by price, because sort order would give away hidden prices.

Private link tokens are 192-bit `crypto.randomBytes` (base64url). Unknown tokens return `404`. Revoked or expired links return `410`.

---

## 2. Local development

### Prerequisites
- Node.js **20+**
- MySQL 5.7+/8 or MariaDB 10.3+ (XAMPP works locally; Hostinger includes MySQL)
- A Cloudinary account (free tier is fine). Without one, the app works but image uploads return `503`.

### Backend (run from the repo root)
```bash
npm install                   # server dependencies live in the root package.json
cp backend/.env.example backend/.env    # then edit values (see below)
npm run seed:admin -- --email you@example.com --password "YourStrongPass1" --name "Your Name"
npm run dev                   # http://localhost:5000
```

### Frontend
```bash
cd frontend
npm install
npm run dev                   # http://localhost:5173  (proxies /api → localhost:5000)
```

> **The built frontend (`frontend/dist`) is committed**, so the server can host the website without a build step on the host. After changing anything in `frontend/src`, run `npm run build:frontend` from the repo root and commit `frontend/dist` along with your changes.

Open:
- Admin: http://localhost:5173/admin
- Public catalogue: http://localhost:5173/catalogue

### Tests
```bash
npm test        # uses database gm_sparelink_test (create it first; override with TEST_DB_NAME). Its tables are dropped and recreated.
```
The tests cover auth, injection attempts, the full price-visibility matrix (public / private ON / private OFF / per-product toggle), search leakage, revoke, expiry, preview access, inactive categories and validation.

---

## 3. Environment variables

### `backend/.env`
| Var | Description |
|---|---|
| `NODE_ENV` | `development` / `production` |
| `PORT` | API port (default 5000) |
| `DB_HOST` / `DB_PORT` | MySQL host and port (default `127.0.0.1` / `3306`) |
| `DB_USER` / `DB_PASSWORD` | MySQL user and password |
| `DB_NAME` | Database name (must already exist) |
| `JWT_SECRET` | Long random string (≥32 chars in production). Generate one: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `JWT_EXPIRES_IN` | Session length, e.g. `7d` |
| `CORS_ORIGINS` | Comma-separated frontend origins, e.g. `https://gmsparelink.com` |
| `CLOUDINARY_CLOUD_NAME` / `_API_KEY` / `_API_SECRET` | Cloudinary credentials (server only) |
| `CLOUDINARY_FOLDER` | Root folder for uploads (default `gm-sparelink`) |
| `MAX_UPLOAD_MB` | Upload size limit (default 5) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` | Optional defaults for `npm run seed:admin` |

### `frontend/.env`
| Var | Description |
|---|---|
| `VITE_API_URL` | Leave empty in dev. In production, set the API base, e.g. `https://api.gmsparelink.com/api`. Leave empty if the API is served on the same domain under `/api`. |

---

## 4. Database setup

**Local (XAMPP):** start MySQL from the XAMPP control panel, then create the database:
```sql
CREATE DATABASE gm_sparelink CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```
The defaults in `.env.example` (`root`, empty password, `gm_sparelink`) match XAMPP.

**Hostinger:** hPanel → Databases → MySQL Databases → create a database and user. Hostinger prefixes both names, e.g. `u123456789_gmsparelink`. Put the database name, user and password into `DB_NAME`, `DB_USER` and `DB_PASSWORD`, with `DB_HOST=localhost`.

**Tables are created automatically** when the server starts, from [`backend/src/config/schema.sql`](backend/src/config/schema.sql). The script is idempotent, so it never drops data. You can also import that file manually through phpMyAdmin.

Tables: `users`, `categories`, `products`, `client_catalogues`, `settings`. They include:
- unique `slug` on products and categories
- case-insensitive unique category name (via collation)
- unique **optional** SKU (`NULL` values don't collide)
- unique, **case-sensitive** client link `token` (`ascii_bin`)
- a foreign key from products to categories (`ON DELETE RESTRICT`)
- a composite `(status, category_id, created_at)` index for catalogue queries
- all dates stored in UTC

Create or reset an admin at any time:
```bash
npm run seed:admin -- --email admin@gmsparelink.com --password "NewPass123" [--role admin|editor]
```
Roles: `admin` has full access. `editor` can manage dashboard, categories, products, uploads and preview, but not share links or settings.

---

## 5. Cloudinary setup

1. Sign up at cloudinary.com → Dashboard → copy **Cloud name**, **API Key**, **API Secret**.
2. Put them in `backend/.env` (never in the frontend).
3. Restart the backend. **Settings → Image storage** should show "Cloudinary connected".

What the backend does:
- Accepts JPG, PNG, WEBP and AVIF only. It checks both the mimetype and the file's magic bytes, with a size limit.
- Stores originals capped at 2000px under `gm-sparelink/products` or `gm-sparelink/categories`.
- Serves `f_auto,q_auto` responsive URLs (600px cards, 1200px detail, 320px thumbs).
- When an image is replaced or removed, or its product/category is deleted, deletes the old asset.
- `DELETE /api/upload/:publicId` only deletes unsaved uploads from your own folder. It refuses any image still in use.

---

## 6. API reference

All responses are JSON. Errors look like `{ "message": "...", "details": { field: msg } }` with proper status codes (400, 401, 403, 404, 409, 410, 429, 503).
Admin routes need `Authorization: Bearer <token>`.

### Auth
| Method | Path | Notes |
|---|---|---|
| POST | `/api/auth/login` | `{email, password}` → `{token, user}`. Limited to 10 attempts per 15 min. |
| GET | `/api/auth/me` | Current user |
| PUT | `/api/auth/password` | `{currentPassword, newPassword}` |

### Categories (admin/editor)
| Method | Path | Body / Query |
|---|---|---|
| GET | `/api/categories` | `?q=&status=active\|inactive` (includes `productCount`) |
| POST | `/api/categories` | `{name, description?, status?, image?: {url, publicId} }` |
| PUT | `/api/categories/:id` | same fields. `image: null` removes the image. |
| DELETE | `/api/categories/:id` | `409` if the category still has products |

### Products (admin/editor)
| Method | Path | Body / Query |
|---|---|---|
| GET | `/api/products` | `?q=&category=<id>&status=&price=visible\|hidden&sort=name\|rate\|quality\|createdAt\|updatedAt&order=asc\|desc&page=&limit=` |
| GET | `/api/products/qualities` | Distinct quality values (form suggestions) |
| GET | `/api/products/:id` | |
| POST | `/api/products` | `{name, categoryId, description?, quality?, rate?, showPrice?, sku?, status?, image?}` |
| PUT | `/api/products/:id` | same fields |
| DELETE | `/api/products/:id` | Also deletes the Cloudinary image |
| PATCH | `/api/products/:id/price-visibility` | `{showPrice: boolean}` |
| PATCH | `/api/products/:id/status` | `{status: "active"\|"inactive"}` |

### Uploads (admin/editor)
| Method | Path | Notes |
|---|---|---|
| POST | `/api/upload?folder=products\|categories` | multipart, field `image` → `{image: {url, publicId}}` |
| DELETE | `/api/upload/:publicId` | URL-encode the publicId |

### Client links (admin)
| Method | Path | Body / Query |
|---|---|---|
| GET | `/api/client-catalogues` | `?q=&status=active\|inactive\|expired` |
| POST | `/api/client-catalogues` | `{clientName, companyName?, contactNumber?, showPrices?, expiresAt?}` |
| PUT | `/api/client-catalogues/:id` | same fields + `isActive` |
| PATCH | `/api/client-catalogues/:id/status` | `{isActive: boolean}` (revoke / re-activate) |
| DELETE | `/api/client-catalogues/:id` | |

### Catalogue (public, no auth)
The same sub-routes exist under three bases:
- `/api/catalogue/public` (prices never included)
- `/api/catalogue/client/:token` (prices per link + product rule)
- `/api/catalogue/preview/public|private` (admin/editor only. Includes inactive products, marked with `draft: true`.)

| Method | Sub-path | Returns |
|---|---|---|
| GET | `/` | `{catalogue: {type, showPrices, client}, settings, categories[]}` |
| GET | `/products` | `?q=&category=<slug>&sort=newest\|name\|name-desc&page=&limit=` |
| GET | `/search` | same as `/products`, but `q` is required |
| GET | `/products/:slug` | `{product, related[]}` |
| GET | `/categories/:slug` | `{category}` |

Product shape: `{name, slug, description, quality, sku, category: {name, slug}, image: {url, thumb}, price?}`. **`price` exists only when it is allowed.**

### Dashboard & settings
| Method | Path | Access |
|---|---|---|
| GET | `/api/dashboard/stats` | admin/editor |
| GET / PUT | `/api/settings` | admin. Fields: `businessName, tagline, whatsappNumber, phone, email, address, siteUrl` |

---

## 7. Production deployment

### Hostinger (recommended: one Node.js app)
In production, the Express server also serves the built React app, so the whole system is **one Node.js app**. The API is under `/api` and the website is on the same domain.

1. **Database:** hPanel → **Databases → MySQL Databases** → create a database and user, and note the full (prefixed) names and the password.
2. **hPanel → Websites → Add website → Node.js Apps → Import Git repository** → choose this GitHub repo.
3. Build settings:
   | Setting | Value |
   |---|---|
   | Root directory | `/` (repo root) |
   | Node.js version | 20.x or 22.x |
   | Build command | `npm run build` (optional: the frontend is prebuilt) |
   | Start command | `npm start` |
   | Entry file (if asked) | `backend/src/server.js` |
4. **Environment variables** (hPanel → app → Environment variables):
   ```
   NODE_ENV=production
   DB_HOST=localhost
   DB_PORT=3306
   DB_NAME=u123456789_gmsparelink      # your prefixed DB name
   DB_USER=u123456789_gmadmin          # your prefixed DB user
   DB_PASSWORD=<database password>
   JWT_SECRET=<64+ random characters>
   CORS_ORIGINS=https://yourdomain.com
   CLOUDINARY_CLOUD_NAME=...
   CLOUDINARY_API_KEY=...
   CLOUDINARY_API_SECRET=...
   CLOUDINARY_FOLDER=gm-sparelink
   ```
   Hostinger sets `PORT` itself. Don't set `VITE_API_URL`.
5. Deploy. Then create the admin user once, from Hostinger's terminal (SSH) in the app folder:
   ```bash
   npm run seed:admin -- --email admin@yourdomain.com --password "StrongPass123"
   ```
   Tables are created automatically on first start. Optionally load demo products: `npm run seed:demo`.
6. Log in at `https://yourdomain.com/admin` → **Settings → Website URL** = `https://yourdomain.com`.

**Hostinger VPS instead?** Install Node 20+, clone the repo, create `backend/.env`, run `npm install`, then `pm2 start npm --name gm-sparelink -- start`, and put Nginx in front (`proxy_pass http://127.0.0.1:5000;`).

### Separate hosting (API and frontend on different hosts)
#### Backend (Render / Railway / VPS)
1. Set the env vars from section 3, with `NODE_ENV=production`, a strong `JWT_SECRET`, and `CORS_ORIGINS=https://your-frontend-domain`.
2. Install command: `npm ci` (repo root). Start command: `npm start`.
3. Run `npm run seed:admin -- --email ... --password ...` once, from a shell with the same env.
4. The app runs `trust proxy = 1`, so rate limits see real client IPs behind one proxy such as Render or Nginx. Adjust in `src/app.js` if there are more hops.

#### Frontend (Vercel / Netlify / Nginx)
1. `npm ci && npm run build` produces `frontend/dist`.
2. Set `VITE_API_URL=https://api.your-domain.com/api` **at build time**.
3. Configure an SPA fallback so every path serves `index.html`:
   - Netlify `_redirects`: `/*  /index.html  200`
   - Vercel `vercel.json`: `{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }`
   - Nginx: `try_files $uri /index.html;`
4. In **Admin → Settings → Website URL**, enter your public domain (e.g. `https://gmsparelink.com`) so copied and WhatsApp-shared links use it.

#### Single-domain alternative (Nginx)
```nginx
server {
  server_name gmsparelink.com;
  root /var/www/gm-sparelink/frontend/dist;
  location /api/ { proxy_pass http://127.0.0.1:5000; proxy_set_header Host $host; proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for; proxy_set_header X-Forwarded-Proto $scheme; }
  location / { try_files $uri /index.html; }
}
```
With this setup, leave `VITE_API_URL` empty.

---

## 8. Security summary
- bcrypt (12 rounds) password hashing. JWT with expiry. Role-based route guards.
- Helmet headers, strict CORS allow-list, 100 kb JSON limit, gzip compression.
- Rate limits: global 600/min, login 10/15 min, catalogue 120/min, uploads 60/10 min.
- Every SQL query uses `?` placeholders, and objects are never expanded into SQL (`stringifyObjects`). Identifiers such as sort columns come from whitelists. LIKE wildcards in search input are escaped. Express 5's simple query parser blocks nested query objects.
- Field whitelists and type/length validation on every write (no mass assignment), backed by database constraints.
- Image uploads go through type and magic-byte checks and a size limit. The Cloudinary secret stays on the server.
- Price permissions are decided by server-side resolvers and a whitelist serializer, never by the client.
