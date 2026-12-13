// End-to-end image upload test against the REAL Cloudinary account in backend/.env.
// Skipped when Cloudinary is not configured. Cleans up every asset it creates.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { connectDB, closeDB, q } from '../src/config/db.js';
import { createApp } from '../src/app.js';
import { hashPassword } from '../src/controllers/authController.js';
import { cloudinary, cloudinaryEnabled } from '../src/config/cloudinary.js';

const DB = process.env.TEST_DB_NAME || 'gm_sparelink_test';
let server, base, token, categoryId;
const created = new Set();

/** Build a real 64x64 solid-colour PNG (no image libraries needed). */
const png = (r, g, b) => {
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (buf) => { let c = 0xffffffff; for (const x of buf) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const W = 64, ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(W, 4); ihdr[8] = 8; ihdr[9] = 2;
  const row = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: W }, () => [r, g, b]).flat())]);
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(Buffer.concat(Array(W).fill(row)))), chunk('IEND', Buffer.alloc(0))]);
};

const api = async (method, path, body) => {
  const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body && JSON.stringify(body) });
  return { status: res.status, body: await res.json() };
};
const upload = async (buffer, name = 'part.png', type = 'image/png') => {
  const form = new FormData();
  form.append('image', new Blob([buffer], { type }), name);
  const res = await fetch(`${base}/upload?folder=products`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form });
  const body = await res.json();
  if (body.image?.publicId) created.add(body.image.publicId);
  return { status: res.status, body };
};
const existsInCloudinary = async (publicId) => {
  try { await cloudinary.api.resource(publicId); return true; } catch (e) { if (e.error?.http_code === 404) return false; throw e; }
};
const eventually = async (fn, expected, tries = 10) => {
  for (let i = 0; i < tries; i++) { if ((await fn()) === expected) return true; await new Promise((r) => setTimeout(r, 1000)); }
  return false;
};

before(async () => {
  if (!cloudinaryEnabled) return;
  await connectDB(DB);
  for (const t of ['products', 'categories', 'client_catalogues', 'users', 'settings']) await q(`DROP TABLE IF EXISTS ${t}`);
  await connectDB(DB);
  await q('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)', ['Admin', 'img@test.com', await hashPassword('password123'), 'admin']);
  server = createApp().listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
  token = (await (await fetch(`${base}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'img@test.com', password: 'password123' }) })).json()).token;
  categoryId = (await api('POST', '/categories', { name: 'Upload Test' })).body.category._id;
});

after(async () => {
  if (!cloudinaryEnabled) return;
  for (const id of created) await cloudinary.uploader.destroy(id, { invalidate: true }).catch(() => {});
  server?.close();
  await closeDB();
});

test('cloudinary: credentials work (ping)', { skip: !cloudinaryEnabled && 'Cloudinary not configured' }, async () => {
  const res = await api('GET', '/settings/cloudinary-test');
  assert.equal(res.body.ok, true, res.body.message);
});

test('cloudinary: full upload -> save -> catalogue -> replace -> delete flow', { skip: !cloudinaryEnabled && 'Cloudinary not configured' }, async () => {
  // 1. Upload
  const up1 = await upload(png(232, 18, 111));
  assert.equal(up1.status, 201, JSON.stringify(up1.body));
  const img1 = up1.body.image;
  assert.match(img1.url, /^https:\/\/res\.cloudinary\.com\//);
  assert.match(img1.publicId, /^gm-sparelink\/products\//, 'public id must carry our folder prefix (dynamic + fixed folder modes)');
  const fetched = await fetch(img1.url);
  assert.equal(fetched.status, 200);
  assert.match(fetched.headers.get('content-type'), /^image\//);

  // 2. Save on a product
  const created = await api('POST', '/products', { name: 'Image Test Part', categoryId, image: img1, rate: 100, showPrice: true });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const id = created.body.product._id;

  // 3. Catalogue serves an optimised (f_auto,q_auto) URL that loads
  const cat = await fetch(`${base}/catalogue/public/products/image-test-part`).then((r) => r.json());
  assert.match(cat.product.image.url, /f_auto/);
  assert.match(cat.product.image.url, /q_auto/);
  assert.equal((await fetch(cat.product.image.url)).status, 200);
  assert.equal((await fetch(cat.product.image.thumb)).status, 200);

  // 4. Replace image -> old asset is deleted from Cloudinary
  const img2 = (await upload(png(255, 172, 40))).body.image;
  assert.equal((await api('PUT', `/products/${id}`, { image: img2 })).status, 200);
  assert.ok(await eventually(() => existsInCloudinary(img1.publicId), false), 'old image should be deleted after replace');
  assert.equal(await existsInCloudinary(img2.publicId), true);

  // 5. The in-use image can't be deleted via the temp-upload endpoint
  assert.equal((await api('DELETE', `/upload/${encodeURIComponent(img2.publicId)}`)).status, 409);

  // 6. Delete product -> its image is deleted
  assert.equal((await api('DELETE', `/products/${id}`)).status, 200);
  assert.ok(await eventually(() => existsInCloudinary(img2.publicId), false), 'image should be deleted with its product');
});

test('cloudinary: unsaved upload can be discarded; bad files rejected', { skip: !cloudinaryEnabled && 'Cloudinary not configured' }, async () => {
  const tmp = (await upload(png(10, 10, 10))).body.image;
  assert.equal((await api('DELETE', `/upload/${encodeURIComponent(tmp.publicId)}`)).status, 200);
  assert.ok(await eventually(() => existsInCloudinary(tmp.publicId), false));

  assert.equal((await upload(Buffer.from('not really an image'), 'fake.png', 'image/png')).status, 400); // magic bytes
  assert.equal((await upload(Buffer.from('%PDF-1.4'), 'doc.pdf', 'application/pdf')).status, 400); // mimetype
  assert.equal((await api('DELETE', `/upload/${encodeURIComponent('someone-else/x')}`)).status, 400);
});
