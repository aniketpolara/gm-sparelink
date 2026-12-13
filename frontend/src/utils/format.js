const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 });
export const formatPrice = (n) => (typeof n === 'number' ? inr.format(n) : '');

export const formatDate = (d, withTime = false) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', ...(withTime && { hour: '2-digit', minute: '2-digit' }) }) : '—';

/** yyyy-mm-dd for <input type="date"> */
export const toDateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

export const cn = (...c) => c.filter(Boolean).join(' ');
