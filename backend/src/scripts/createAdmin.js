/**
 * Creates (or resets the password of) a staff user.
 * Usage: npm run seed:admin -- --email admin@example.com --password 'StrongPass123' [--name "Admin"] [--role admin|editor]
 * Falls back to ADMIN_EMAIL / ADMIN_PASSWORD / ADMIN_NAME env vars.
 */
import { parseArgs } from 'node:util';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { User, ROLES } from '../models/User.js';

const { values } = parseArgs({ options: { email: { type: 'string' }, password: { type: 'string' }, name: { type: 'string' }, role: { type: 'string' } } });
const email = values.email || process.env.ADMIN_EMAIL;
const password = values.password || process.env.ADMIN_PASSWORD;
const name = values.name || process.env.ADMIN_NAME || 'Administrator';
const role = values.role || 'admin';

if (!email || !password) {
  console.error('Provide --email and --password (or ADMIN_EMAIL / ADMIN_PASSWORD).');
  process.exit(1);
}
if (password.length < 8) { console.error('Password must be at least 8 characters.'); process.exit(1); }
if (!ROLES.includes(role)) { console.error(`Role must be one of: ${ROLES.join(', ')}`); process.exit(1); }

await connectDB();
let user = await User.findOne({ email: email.toLowerCase() });
if (user) {
  Object.assign(user, { password, name, role });
  await user.save();
  console.log(`Updated user ${user.email} (${role}).`);
} else {
  user = await User.create({ email, password, name, role });
  console.log(`Created user ${user.email} (${role}).`);
}
await mongoose.disconnect();
