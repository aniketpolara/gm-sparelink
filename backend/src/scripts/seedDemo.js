/**
 * Seeds demo textile-machinery categories and products. Safe to re-run: existing slugs/SKUs are skipped.
 * Usage: npm run seed:demo           (add products)
 *        npm run seed:demo -- --reset (delete ALL products, categories and client links first)
 */
import { parseArgs } from 'node:util';
import { connectDB, closeDB, one, q } from '../config/db.js';
import { generateToken } from '../models/index.js';
import { slugify } from '../utils/helpers.js';

const { values } = parseArgs({ options: { reset: { type: 'boolean', default: false } } });

// [name, description, products: [name, sku, quality, rate, showPrice, description, active?]]
const DATA = [
  ['Spinning Parts', 'Ring frame, speed frame and drafting system spares for spinning mills.', [
    ['Ring Frame Spindle (HP Type)', 'SP-RF-101', 'OEM', 1450, true, 'High-speed ring frame spindle with precision-ground blade. Suitable for speeds up to 25,000 rpm. Low vibration and low power consumption.'],
    ['Top Roller Cots 28mm', 'SP-CT-102', 'Premium', 85, true, 'Synthetic rubber cots, 65° shore hardness, 28 x 19 x 28 mm. Excellent resistance to lapping and ozone.'],
    ['Bottom Apron 37 x 28 x 1mm', 'SP-AP-103', 'Premium', 42, true, 'Precision bottom apron for ring frame drafting. Anti-static, uniform thickness for better yarn evenness.'],
    ['Ring Traveller C1 EL Udr', 'SP-TR-104', 'OEM', 650, false, 'Box of 1000 travellers. Elliptical profile, surface-treated for long running life on cotton counts Ne 30–60.'],
    ['Spindle Tape 10mm', 'SP-TP-105', 'Standard', 38, true, 'Polyamide spindle tape, 10 mm width. Low stretch, consistent spindle speed. Price per metre.'],
    ['Lappet Hook Assembly', 'SP-LH-106', 'Standard', 55, true, 'Thread guide (lappet) with ceramic eyelet. Fits LR and LMW ring frames.'],
    ['Pneumafil Suction Tube', 'SP-PN-107', 'Aftermarket', 120, false, 'Pneumafil flute with replaceable nozzle for end-break suction on ring frames.'],
    ['Top Arm Pressure Spring Set', 'SP-TA-108', 'OEM', 980, true, 'Replacement spring set for pendulum top arms. Uniform loading across all drafting zones.', false],
  ]],
  ['Weaving & Loom Parts', 'Rapier, air-jet and shuttle loom spares for weaving units.', [
    ['Rapier Gripper (Left Hand)', 'WV-RG-201', 'OEM', 3200, true, 'Giver gripper for rapier looms. Hardened steel clamp for reliable weft transfer at high speeds.'],
    ['Rapier Gripper (Right Hand)', 'WV-RG-202', 'OEM', 3200, true, 'Taker gripper for rapier looms. Matched pair with left-hand gripper WV-RG-201.'],
    ['Rapier Tape 190cm', 'WV-RT-203', 'Premium', 2750, false, 'Carbon-fibre reinforced rapier tape. Light weight, high wear resistance, low noise.'],
    ['Heald Wire 330mm', 'WV-HW-204', 'Standard', 4, true, 'Flat steel heald wire, 330 mm, C-type end. Price per piece; sold in bundles of 1000.'],
    ['Stainless Steel Reed 80 Dents', 'WV-RD-205', 'Premium', 5600, true, 'All-metal reed, 80 dents per inch, 190 cm working width. Polished dents for minimal yarn abrasion.'],
    ['Drop Wire (Open Type)', 'WV-DW-206', 'Standard', 2, true, 'Warp stop motion drop wire, 165 x 11 x 0.3 mm. Price per piece.'],
    ['Temple Ring Set', 'WV-TM-207', 'Aftermarket', 450, false, 'Set of temple rings with needle points for fabric width control. Fits most rapier looms.'],
    ['Picking Stick (Shuttle Loom)', 'WV-PS-208', 'Standard', 380, true, 'Seasoned hardwood picking stick for plain shuttle looms.'],
  ]],
  ['Knitting Parts', 'Needles, sinkers and feeders for circular and flat knitting machines.', [
    ['Latch Needle VO 74.41 G02', 'KN-ND-301', 'OEM', 18, true, 'Circular knitting latch needle, 24 gauge. Price per piece; box of 100.'],
    ['Knitting Sinker', 'KN-SK-302', 'Premium', 9, true, 'Precision sinker for single jersey machines. Price per piece.'],
    ['Positive Yarn Feeder', 'KN-YF-303', 'OEM', 2400, false, 'Positive storage feeder with knot catcher and stop motion sensor.'],
    ['Feeder Drive Belt', 'KN-FB-304', 'Standard', 1600, true, 'Toothed polyurethane belt for positive feeder drive. Length to order.'],
    ['Cylinder Cam Box', 'KN-CB-305', 'OEM', 6800, true, 'Replacement cam box for 30" single jersey circular knitting machines.'],
  ]],
  ['Carding & Blowroom', 'Card clothing and blowroom spares for fibre preparation.', [
    ['Cylinder Card Wire', 'CD-CW-401', 'Premium', 18500, false, 'Metallic card clothing for cylinders. Hardened tips for long life and clean carding. Price per set.'],
    ['Doffer Wire', 'CD-DW-402', 'Premium', 9200, false, 'Metallic doffer clothing, optimised for fibre transfer. Price per set.'],
    ['Licker-in Wire', 'CD-LW-403', 'OEM', 4800, true, 'Interlocking licker-in wire with heat-treated teeth.'],
    ['Revolving Flat Top', 'CD-FT-404', 'Standard', 650, true, 'Flat top clothing strip for revolving flats. Price per flat.'],
    ['Coiler Gear Set', 'CD-CG-405', 'Aftermarket', 1250, true, 'Nylon coiler gear set for card can coilers.'],
  ]],
  ['Winding & Autoconer', 'Spares for automatic winding and yarn clearing.', [
    ['Air Splicer Head', 'WN-SP-501', 'OEM', 14500, false, 'Pneumatic splicer head for automatic winders. Strong, near-invisible joints.'],
    ['Yarn Tensioner Assembly', 'WN-TN-502', 'OEM', 2100, true, 'Disc-type yarn tensioner with adjustable pressure.'],
    ['Grooved Winding Drum', 'WN-DR-503', 'Premium', 5400, true, 'Hard-chromed grooved drum for precision package build.'],
    ['Yarn Clearer Sensor', 'WN-YC-504', 'OEM', 11800, false, 'Capacitive yarn clearer sensing head for fault detection.'],
  ]],
  ['Bearings & Power Transmission', 'Bearings, belts and drive components used across textile machines.', [
    ['Top Roller Bearing 19mm', 'BR-TR-601', 'OEM', 210, true, 'Sealed top roller bearing for drafting systems. Pre-greased, maintenance free.'],
    ['Spindle Bolster Insert', 'BR-SB-602', 'Standard', 165, true, 'Bolster insert for HP spindles. Reduces vibration and wear.'],
    ['Tangential Drive Belt', 'BR-TB-603', 'Premium', 7500, false, 'Endless tangential belt for ring frame spindle drive. Length to order.'],
    ['Timing Pulley T10', 'BR-TP-604', 'Standard', 540, true, 'Aluminium timing pulley, T10 profile, pilot bore.'],
  ]],
];

await connectDB();

if (values.reset) {
  await q('DELETE FROM products');
  await q('DELETE FROM categories');
  await q('DELETE FROM client_catalogues');
  console.log('Cleared products, categories and client links.');
}

let catCount = 0, prodCount = 0;
for (const [name, description, products] of DATA) {
  const slug = slugify(name);
  let cat = await one('SELECT id FROM categories WHERE slug = ?', [slug]);
  if (!cat) {
    const { insertId } = await q('INSERT INTO categories (name, slug, description) VALUES (?, ?, ?)', [name, slug, description]);
    cat = { id: insertId };
    catCount++;
  }
  for (const [pName, sku, quality, rate, showPrice, desc, active = true] of products) {
    const pSlug = slugify(pName);
    if (await one('SELECT id FROM products WHERE slug = ? OR sku = ?', [pSlug, sku])) continue;
    await q(
      'INSERT INTO products (name, slug, sku, quality, rate, show_price, description, category_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [pName, pSlug, sku, quality, rate, showPrice, desc, cat.id, active ? 'active' : 'inactive']
    );
    prodCount++;
  }
}

await q("UPDATE settings SET tagline = ? WHERE id = 1 AND tagline = 'Quality spare parts catalogue'", [
  'Spinning, weaving, knitting and winding spares for textile mills across India.',
]);

if (!(await one("SELECT id FROM client_catalogues WHERE client_name = 'Demo Client'"))) {
  const token = generateToken();
  await q('INSERT INTO client_catalogues (client_name, company_name, show_prices, token) VALUES (?, ?, 1, ?)', ['Demo Client', 'Demo Textiles Pvt Ltd', token]);
  console.log(`Demo client link: /catalogue/client/${token}`);
}

console.log(`Added ${catCount} categories and ${prodCount} products.`);
await closeDB();
