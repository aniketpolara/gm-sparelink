import { one, q } from '../config/db.js';
import { generateToken, mapClientLink } from '../models/index.js';
import { badRequest, notFound } from '../utils/ApiError.js';
import { assertId, buildSet, likeContains, str } from '../utils/helpers.js';
import { PHONE, validate } from '../utils/validate.js';

const SCHEMA = {
  clientName: { type: 'string', required: true, max: 100, label: 'Client name' },
  companyName: { type: 'string', max: 120, label: 'Company name' },
  contactNumber: { type: 'string', max: 20, pattern: PHONE, label: 'Contact number' },
  showPrices: { type: 'boolean' },
  expiresAt: { type: 'date', nullable: true, label: 'Expiry date' },
  isActive: { type: 'boolean' },
};
const COLUMNS = { clientName: 'client_name', companyName: 'company_name', contactNumber: 'contact_number', showPrices: 'show_prices', expiresAt: 'expires_at', isActive: 'is_active', token: 'token' };

const findById = async (id) => mapClientLink(await one('SELECT * FROM client_catalogues WHERE id = ?', [id]));

export const listClientCatalogues = async (req, res) => {
  const where = [];
  const params = [];
  const qs = str(req.query.q);
  const status = str(req.query.status);
  const now = new Date();
  if (qs) {
    const like = likeContains(qs);
    where.push('(client_name LIKE ? OR company_name LIKE ? OR contact_number LIKE ?)');
    params.push(like, like, like);
  }
  if (status === 'active') { where.push('is_active = 1 AND (expires_at IS NULL OR expires_at > ?)'); params.push(now); }
  if (status === 'inactive') where.push('is_active = 0');
  if (status === 'expired') { where.push('expires_at IS NOT NULL AND expires_at <= ?'); params.push(now); }
  const rows = await q(`SELECT * FROM client_catalogues ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY created_at DESC, id DESC`, params);
  res.json({ links: rows.map(mapClientLink) });
};

export const createClientCatalogue = async (req, res) => {
  const data = validate(req.body, SCHEMA);
  if (data.expiresAt && data.expiresAt <= new Date()) throw badRequest('Expiry date must be in the future');
  data.token = generateToken();
  const { sql, params } = buildSet(data, COLUMNS);
  const { insertId } = await q(`INSERT INTO client_catalogues SET ${sql}`, params);
  res.status(201).json({ link: await findById(insertId) });
};

export const updateClientCatalogue = async (req, res) => {
  const id = assertId(req.params.id);
  if (!(await findById(id))) throw notFound('Client link not found');
  const { sql, params } = buildSet(validate(req.body, SCHEMA, { partial: true }), COLUMNS);
  if (sql) await q(`UPDATE client_catalogues SET ${sql} WHERE id = ?`, [...params, id]);
  res.json({ link: await findById(id) });
};

export const setClientCatalogueStatus = async (req, res) => {
  if (typeof req.body?.isActive !== 'boolean') throw badRequest('isActive must be true or false');
  const id = assertId(req.params.id);
  const { affectedRows } = await q('UPDATE client_catalogues SET is_active = ? WHERE id = ?', [req.body.isActive, id]);
  if (!affectedRows) throw notFound('Client link not found');
  res.json({ link: await findById(id) });
};

export const deleteClientCatalogue = async (req, res) => {
  const { affectedRows } = await q('DELETE FROM client_catalogues WHERE id = ?', [assertId(req.params.id)]);
  if (!affectedRows) throw notFound('Client link not found');
  res.json({ message: 'Client link deleted' });
};
