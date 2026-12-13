/**
 * Creates (or resets the password of) a staff user.
 * Usage: npm run seed:admin -- --email admin@example.com --password 'StrongPass123' [--name "Admin"] [--role admin|editor]
 * Falls back to ADMIN_EMAIL / ADMIN_PASSWORD / ADMIN_NAME env vars.
 */
import { parseArgs } from 'node:util';
import { connectDB, closeDB, one, q } from '../config/db.js';
import { hashPassword } from '../controllers/authController.js';

const ROLES = ['admin', 'editor'];
const { values } = parseArgs({ options: { email: { type: 'string' }, password: { type: 'string' }, name: { type: 'string' }, role: { type: 'string' } } });
const email = (values.email || process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const password = values.password || process.env.ADMIN_PASSWORD;
const name = values.name || process.env.ADMIN_NAME || 'Administrator';
const role = values.role || 'admin';

const fail = (msg) => { console.error(msg); process.exit(1); };
if (!email || !password) fail('Provide --email and --password (or ADMIN_EMAIL / ADMIN_PASSWORD).');
if (!/^\S+@\S+\.\S+$/.test(email)) fail('Invalid email.');
if (password.length < 8) fail('Password must be at least 8 characters.');
if (!ROLES.includes(role)) fail(`Role must be one of: ${ROLES.join(', ')}`);

await connectDB();
const hash = await hashPassword(password);
if (await one('SELECT id FROM users WHERE email = ?', [email])) {
  await q('UPDATE users SET password = ?, name = ?, role = ? WHERE email = ?', [hash, name, role, email]);
  console.log(`Updated user ${email} (${role}).`);
} else {
  await q('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)', [name, email, hash, role]);
  console.log(`Created user ${email} (${role}).`);
}
await closeDB();
