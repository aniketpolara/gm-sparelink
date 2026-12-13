// Integration tests against a real MySQL/MariaDB database (TEST_DB_NAME, default gm_sparelink_test).
// The database must exist; all its tables are dropped and recreated.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { connectDB, closeDB, q } from '../src/config/db.js';
import { createApp } from '../src/app.js';
import { hashPassword } from '../src/controllers/authController.js';

const DB = process.env.TEST_DB_NAME || 'gm_sparelink_test';
const dropAll = async () => {
  for (const t of ['products', 'categories', 'client_catalogues', 'users', 'settings']) await q(`DROP TABLE IF EXISTS ${t}`);
};
let server, base, token;

const api = async (method, path, body, auth = token) => {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(auth && { Authorization: `Bearer ${auth}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
};

before(async () => {
  await connectDB(DB);
  await dropAll();
  await closeDB();
  await connectDB(DB); // recreate schema from scratch
  await q('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)', ['Admin', 'admin@test.com', await hashPassword('password123'), 'admin']);
  server = createApp().listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  server.close();
  await dropAll();
  await closeDB();
});

const ids = {};

test('auth: rejects bad credentials, accepts good ones, protects admin routes', async () => {
  assert.equal((await api('POST', '/auth/login', { email: 'admin@test.com', password: 'wrong' }, null)).status, 401);
  assert.equal((await api('POST', '/auth/login', { email: { $ne: null }, password: 'x' }, null)).status, 400); // object rejected, no login
  const ok = await api('POST', '/auth/login', { email: 'admin@test.com', password: 'password123' }, null);
  assert.equal(ok.status, 200);
  assert.equal(ok.body.user.password, undefined);
  token = ok.body.token;
  assert.equal((await api('GET', '/products', null, null)).status, 401);
  assert.equal((await api('GET', '/auth/me')).body.user.email, 'admin@test.com');
});

test('setup: categories and products (A: ON, B: OFF, C: ON, D: inactive)', async () => {
  const cat = await api('POST', '/categories', { name: 'Brake Parts', description: 'Pads and discs' });
  assert.equal(cat.status, 201);
  assert.equal(cat.body.category.slug, 'brake-parts');
  ids.cat = cat.body.category._id;
  assert.equal((await api('POST', '/categories', { name: 'brake parts' })).status, 409); // case-insensitive unique

  const mk = (name, rate, showPrice, extra = {}) => api('POST', '/products', { name, rate, showPrice, categoryId: ids.cat, quality: 'OEM', ...extra });
  const a = await mk('Product A', 500, true, { sku: 'bp-001' });
  assert.equal(a.status, 201);
  assert.equal(a.body.product.sku, 'BP-001');
  ids.a = a.body.product._id;
  ids.b = (await mk('Product B', 750, false)).body.product._id;
  ids.c = (await mk('Product C', 300, true)).body.product._id;
  ids.d = (await mk('Product D', 999, true, { status: 'inactive' })).body.product._id;
  assert.equal((await mk('Dup', 1, true, { sku: 'BP-001' })).status, 409);
  assert.equal((await mk('Bad', -5, true)).status, 400);
});

const priceMap = (products) => Object.fromEntries(products.map((p) => [p.name, p.price]));

test('public catalogue NEVER exposes a price, even with product toggle ON', async () => {
  const res = await api('GET', '/catalogue/public/products', null, null);
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.products.map((p) => p.name).sort(), ['Product A', 'Product B', 'Product C']); // D inactive
  for (const p of res.body.products) {
    assert.ok(!('price' in p) && !('rate' in p) && !('showPrice' in p), `${p.name} leaked price data`);
    assert.ok(!('_id' in p) && !('categoryId' in p), 'internal ids leaked');
  }
  const raw = JSON.stringify(res.body);
  assert.ok(!raw.includes('500') && !raw.includes('750') && !raw.includes('300'));

  const detail = await api('GET', '/catalogue/public/products/product-a', null, null);
  assert.equal(detail.status, 200);
  assert.ok(!('price' in detail.body.product));
  const info = await api('GET', '/catalogue/public', null, null);
  assert.equal(info.body.catalogue.showPrices, false);
});

test('private link ON: price only where product toggle is also ON', async () => {
  const link = await api('POST', '/client-catalogues', { clientName: 'Ravi', companyName: 'Ravi Motors', showPrices: true });
  assert.equal(link.status, 201);
  assert.match(link.body.link.token, /^[A-Za-z0-9_-]{32}$/);
  ids.linkOn = link.body.link;

  const res = await api('GET', `/catalogue/client/${ids.linkOn.token}/products`, null, null);
  assert.equal(res.status, 200);
  assert.deepEqual(priceMap(res.body.products), { 'Product A': 500, 'Product B': undefined, 'Product C': 300 });
  assert.ok(!('price' in res.body.products.find((p) => p.name === 'Product B')));
  assert.ok(!JSON.stringify(res.body).includes('750'));

  const detailB = await api('GET', `/catalogue/client/${ids.linkOn.token}/products/product-b`, null, null);
  assert.ok(!('price' in detailB.body.product));
  const info = await api('GET', `/catalogue/client/${ids.linkOn.token}`, null, null);
  assert.equal(info.body.catalogue.client.name, 'Ravi');
  assert.equal(info.body.catalogue.client.contactNumber, undefined);
});

test('private link OFF: no prices at all', async () => {
  const link = (await api('POST', '/client-catalogues', { clientName: 'Sita', showPrices: false })).body.link;
  const res = await api('GET', `/catalogue/client/${link.token}/products`, null, null);
  assert.ok(res.body.products.every((p) => !('price' in p)));
});

test('search respects permissions on public and private catalogues', async () => {
  const pub = await api('GET', '/catalogue/public/search?q=bp-001', null, null);
  assert.equal(pub.body.products.length, 1);
  assert.ok(!('price' in pub.body.products[0]));
  const priv = await api('GET', `/catalogue/client/${ids.linkOn.token}/search?q=product`, null, null);
  assert.deepEqual(priceMap(priv.body.products), { 'Product A': 500, 'Product B': undefined, 'Product C': 300 });
  const byCat = await api('GET', '/catalogue/public/search?q=brake', null, null);
  assert.equal(byCat.body.products.length, 3);
  assert.equal((await api('GET', '/catalogue/public/search', null, null)).status, 400);
  const rx = await api('GET', '/catalogue/public/search?q=' + encodeURIComponent('.*('), null, null);
  assert.equal(rx.status, 200); // regex chars escaped
});

test('toggling product price visibility takes effect immediately', async () => {
  await api('PATCH', `/products/${ids.a}/price-visibility`, { showPrice: false });
  let res = await api('GET', `/catalogue/client/${ids.linkOn.token}/products`, null, null);
  assert.equal(priceMap(res.body.products)['Product A'], undefined);
  await api('PATCH', `/products/${ids.a}/price-visibility`, { showPrice: true });
  res = await api('GET', `/catalogue/client/${ids.linkOn.token}/products`, null, null);
  assert.equal(priceMap(res.body.products)['Product A'], 500);
});

test('revoked, expired and unknown links are refused', async () => {
  await api('PATCH', `/client-catalogues/${ids.linkOn._id}/status`, { isActive: false });
  assert.equal((await api('GET', `/catalogue/client/${ids.linkOn.token}/products`, null, null)).status, 410);
  await api('PATCH', `/client-catalogues/${ids.linkOn._id}/status`, { isActive: true });
  assert.equal((await api('GET', `/catalogue/client/${ids.linkOn.token}/products`, null, null)).status, 200);

  await q('UPDATE client_catalogues SET expires_at = ? WHERE id = ?', [new Date(Date.now() - 1000), ids.linkOn._id]);
  assert.equal((await api('GET', `/catalogue/client/${ids.linkOn.token}`, null, null)).status, 410);
  assert.equal((await api('GET', '/catalogue/client/nonexistenttokenvalue1234567', null, null)).status, 404);
  assert.equal((await api('GET', `/catalogue/client/${ids.linkOn._id}`, null, null)).status, 404); // DB id is not a token
  assert.equal((await api('POST', '/client-catalogues', { clientName: 'X', expiresAt: '2000-01-01' })).status, 400);
});

test('preview: admin only, includes drafts, same price rule', async () => {
  assert.equal((await api('GET', '/catalogue/preview/private/products', null, null)).status, 401);
  const priv = await api('GET', '/catalogue/preview/private/products');
  assert.deepEqual(priceMap(priv.body.products), { 'Product A': 500, 'Product B': undefined, 'Product C': 300, 'Product D': 999 });
  assert.equal(priv.body.products.find((p) => p.name === 'Product D').draft, true);
  const pub = await api('GET', '/catalogue/preview/public/products');
  assert.ok(pub.body.products.every((p) => !('price' in p)));
});

test('inactive category hides its products publicly; stays hidden', async () => {
  await api('PUT', `/categories/${ids.cat}`, { status: 'inactive' });
  assert.equal((await api('GET', '/catalogue/public/products', null, null)).body.products.length, 0);
  assert.equal((await api('GET', '/catalogue/public/products/product-a', null, null)).status, 404);
  await api('PUT', `/categories/${ids.cat}`, { status: 'active' });
});

test('deleting a category deletes its products', async () => {
  const cat = (await api('POST', '/categories', { name: 'Throwaway' })).body.category._id;
  for (const name of ['Gone 1', 'Gone 2']) assert.equal((await api('POST', '/products', { name, categoryId: cat, rate: 1, status: 'active' })).status, 201);
  const del = await api('DELETE', `/categories/${cat}`);
  assert.equal(del.status, 200);
  assert.equal(del.body.productsDeleted, 2);
  assert.equal((await api('GET', `/products?category=${cat}`)).body.products.length, 0);
  assert.equal((await api('GET', `/products?q=Gone`)).body.products.length, 0);
});

test('admin product list, stats and validation', async () => {
  const list = await api('GET', `/products?category=${ids.cat}&status=active&sort=rate&order=asc`);
  assert.deepEqual(list.body.products.map((p) => p.rate), [300, 500, 750]);
  const stats = (await api('GET', '/dashboard/stats')).body.stats;
  assert.deepEqual(
    { t: stats.totalProducts, a: stats.activeProducts, i: stats.inactiveProducts, v: stats.visiblePrices, h: stats.hiddenPrices, c: stats.totalCategories },
    { t: 4, a: 3, i: 1, v: 3, h: 1, c: 1 }
  );
  assert.equal((await api('GET', '/products/not-an-id')).status, 400);
  assert.equal((await api('PUT', `/products/${ids.a}`, { image: { url: 'https://evil.com/x.jpg', publicId: 'x' } })).status, 400);
  assert.equal((await api('POST', '/upload')).status, process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_SECRET ? 400 : 503); // missing file / not configured
});

test('mysql: tokens are case-sensitive; empty SKUs do not collide', async () => {
  const link = (await api('POST', '/client-catalogues', { clientName: 'Case', showPrices: true })).body.link;
  const flipped = link.token.replace(/[a-z]/, (c) => c.toUpperCase());
  if (flipped !== link.token) assert.equal((await api('GET', `/catalogue/client/${flipped}`, null, null)).status, 404);
  const mk = (name) => api('POST', '/products', { name, sku: '', categoryId: ids.cat });
  assert.equal((await mk('No SKU 1')).status, 201);
  const second = await mk('No SKU 2');
  assert.equal(second.status, 201);
  assert.equal(second.body.product.sku, null);
});
