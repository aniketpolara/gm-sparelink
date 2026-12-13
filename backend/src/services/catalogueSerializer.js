import { optimizedImage } from './imageService.js';

/**
 * THE price-visibility rule. Every catalogue response goes through this.
 *   finalVisible = product.showPrice AND catalogue.showPrices
 * The public catalogue always passes catalogueShowPrices = false.
 * When not visible, the `price` key is omitted entirely (no 0, no null).
 */
export const isPriceVisible = (product, catalogueShowPrices) =>
  catalogueShowPrices === true && product.showPrice === true && typeof product.rate === 'number';

const categoryRef = (c) => (c && c.name ? { name: c.name, slug: c.slug } : null);

/** Whitelist serializer: only fields listed here can ever reach a catalogue visitor. */
export const serializeProduct = (p, catalogueShowPrices, { detail = false, preview = false } = {}) => {
  const out = {
    name: p.name,
    slug: p.slug,
    description: detail ? p.description : truncate(p.description, 160),
    quality: p.quality || '',
    sku: p.sku || '',
    category: categoryRef(p.categoryId),
    image: optimizedImage(p.image, detail ? 1200 : 600),
  };
  if (isPriceVisible(p, catalogueShowPrices)) out.price = p.rate;
  if (preview && p.status !== 'active') out.draft = true;
  return out;
};

export const serializeCategory = (c, productCount) => ({
  name: c.name,
  slug: c.slug,
  description: c.description || '',
  image: optimizedImage(c.image, 600),
  ...(productCount !== undefined && { productCount }),
});

const truncate = (s = '', n) => (s.length > n ? `${s.slice(0, n).trimEnd()}…` : s);
