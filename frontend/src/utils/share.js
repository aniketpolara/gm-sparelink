const digits = (n = '') => n.replace(/\D/g, '');

/** wa.me link; with a number it opens that chat, without one the user picks a contact. */
export const whatsappUrl = (text, phone = '') => {
  const p = digits(phone);
  return `https://wa.me/${p.length === 10 ? `91${p}` : p}?text=${encodeURIComponent(text)}`;
};

export const copyText = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for non-secure contexts (e.g. testing over LAN IP on a phone)
    const ta = Object.assign(document.createElement('textarea'), { value: text, style: 'position:fixed;opacity:0' });
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
};

export const siteOrigin = (settingsSiteUrl) => settingsSiteUrl || window.location.origin;
export const publicCatalogueUrl = (origin) => `${origin}/catalogue`;
export const clientCatalogueUrl = (origin, token) => `${origin}/catalogue/client/${token}`;

export const publicShareMessage = (url, business = 'GM SPARE LINK') =>
  `Hello! Explore the ${business} product catalogue:\n${url}`;
export const clientShareMessage = (url, client, business = 'GM SPARE LINK') =>
  `Hello ${client},\nHere is your personalised ${business} product catalogue:\n${url}`;

export const linkStatus = (link) => {
  if (!link.isActive) return 'inactive';
  if (link.expiresAt && new Date(link.expiresAt) <= new Date()) return 'expired';
  return 'active';
};
