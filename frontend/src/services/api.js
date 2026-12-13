import axios from 'axios';

export const TOKEN_KEY = 'gm_admin_token';

export const http = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api', timeout: 30000 });

http.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

http.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err.response?.status;
    if (status === 401 && localStorage.getItem(TOKEN_KEY) && !err.config.url.includes('/auth/login')) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event('auth:logout'));
    }
    err.message = err.response?.data?.message || (err.code === 'ECONNABORTED' ? 'Request timed out' : 'Network error. Check your connection.');
    err.status = status;
    err.details = err.response?.data?.details;
    return Promise.reject(err);
  }
);

const data = (p) => p.then((r) => r.data);

export const authApi = {
  login: (body) => data(http.post('/auth/login', body)),
  me: () => data(http.get('/auth/me')),
  changePassword: (body) => data(http.put('/auth/password', body)),
};

export const dashboardApi = { stats: () => data(http.get('/dashboard/stats')) };

export const categoryApi = {
  list: (params) => data(http.get('/categories', { params })),
  create: (body) => data(http.post('/categories', body)),
  update: (id, body) => data(http.put(`/categories/${id}`, body)),
  remove: (id) => data(http.delete(`/categories/${id}`)),
};

export const productApi = {
  list: (params) => data(http.get('/products', { params })),
  get: (id) => data(http.get(`/products/${id}`)),
  qualities: () => data(http.get('/products/qualities')),
  create: (body) => data(http.post('/products', body)),
  update: (id, body) => data(http.put(`/products/${id}`, body)),
  remove: (id) => data(http.delete(`/products/${id}`)),
  setPriceVisibility: (id, showPrice) => data(http.patch(`/products/${id}/price-visibility`, { showPrice })),
  setStatus: (id, status) => data(http.patch(`/products/${id}/status`, { status })),
};

export const uploadApi = {
  upload: (file, folder = 'products', onProgress) => {
    const form = new FormData();
    form.append('image', file);
    return data(http.post('/upload', form, { params: { folder }, timeout: 120000, onUploadProgress: (e) => onProgress?.(Math.round((e.loaded / (e.total || 1)) * 100)) }));
  },
  remove: (publicId) => data(http.delete(`/upload/${encodeURIComponent(publicId)}`)),
};

export const clientLinkApi = {
  list: (params) => data(http.get('/client-catalogues', { params })),
  create: (body) => data(http.post('/client-catalogues', body)),
  update: (id, body) => data(http.put(`/client-catalogues/${id}`, body)),
  setStatus: (id, isActive) => data(http.patch(`/client-catalogues/${id}/status`, { isActive })),
  remove: (id) => data(http.delete(`/client-catalogues/${id}`)),
};

export const settingsApi = {
  get: () => data(http.get('/settings')),
  update: (body) => data(http.put('/settings', body)),
  testCloudinary: () => data(http.get('/settings/cloudinary-test', { timeout: 20000 })),
};

/** Catalogue API bound to a base path: /catalogue/public, /catalogue/client/:token or /catalogue/preview/:mode */
export const catalogueApi = (base) => ({
  info: () => data(http.get(base)),
  products: (params) => data(http.get(`${base}/products`, { params })),
  search: (params) => data(http.get(`${base}/search`, { params })),
  product: (slug) => data(http.get(`${base}/products/${encodeURIComponent(slug)}`)),
  category: (slug) => data(http.get(`${base}/categories/${encodeURIComponent(slug)}`)),
});
