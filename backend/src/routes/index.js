import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { protect, authorize } from '../middleware/auth.js';
import { uploadImage, verifyImageBytes } from '../middleware/upload.js';
import * as auth from '../controllers/authController.js';
import * as categories from '../controllers/categoryController.js';
import * as products from '../controllers/productController.js';
import * as catalogue from '../controllers/catalogueController.js';
import * as clients from '../controllers/clientCatalogueController.js';
import * as misc from '../controllers/miscController.js';
import { ensureCloudinary } from '../services/imageService.js';

const router = Router();
const limiter = (windowMin, limit, message) =>
  rateLimit({ windowMs: windowMin * 60_000, limit, standardHeaders: 'draft-7', legacyHeaders: false, message: { message } });

const ADMIN = authorize('admin');
const STAFF = authorize('admin', 'editor');

/* ---------- Auth ---------- */
router.post('/auth/login', limiter(15, 10, 'Too many login attempts. Try again in 15 minutes.'), auth.login);
router.get('/auth/me', protect, auth.me);
router.put('/auth/password', protect, auth.changePassword);

/* ---------- Public catalogue (prices ALWAYS hidden) ---------- */
const catalogueRoutes = () => {
  const r = Router({ mergeParams: true });
  r.get('/', catalogue.getCatalogueInfo);
  r.get('/products', catalogue.listCatalogueProducts);
  r.get('/search', catalogue.listCatalogueProducts);
  r.get('/products/:slug', catalogue.getCatalogueProduct);
  r.get('/categories/:slug', catalogue.getCatalogueCategory);
  return r;
};
const catalogueLimiter = limiter(1, 120, 'Too many requests. Please slow down.');
router.use('/catalogue/public', catalogueLimiter, catalogue.resolvePublic, catalogueRoutes());
router.use('/catalogue/client/:token', catalogueLimiter, catalogue.resolveClient, catalogueRoutes());
router.use('/catalogue/preview/:mode', protect, STAFF, catalogue.resolvePreview, catalogueRoutes());

/* ---------- Admin ---------- */
router.get('/dashboard/stats', protect, STAFF, misc.getStats);

router.get('/categories', protect, STAFF, categories.listCategories);
router.post('/categories', protect, STAFF, categories.createCategory);
router.put('/categories/:id', protect, STAFF, categories.updateCategory);
router.delete('/categories/:id', protect, STAFF, categories.deleteCategory);

router.get('/products', protect, STAFF, products.listProducts);
router.get('/products/qualities', protect, STAFF, products.listQualities);
router.get('/products/:id', protect, STAFF, products.getProduct);
router.post('/products', protect, STAFF, products.createProduct);
router.put('/products/:id', protect, STAFF, products.updateProduct);
router.delete('/products/:id', protect, STAFF, products.deleteProduct);
router.patch('/products/:id/price-visibility', protect, STAFF, products.setPriceVisibility);
router.patch('/products/:id/status', protect, STAFF, products.setStatus);

router.post('/upload', protect, STAFF, limiter(10, 60, 'Upload limit reached. Try again shortly.'), (_req, _res, next) => (ensureCloudinary(), next()), uploadImage, verifyImageBytes, misc.uploadImageHandler);
router.delete('/upload/:publicId', protect, STAFF, misc.deleteUploadHandler);

router.get('/client-catalogues', protect, ADMIN, clients.listClientCatalogues);
router.post('/client-catalogues', protect, ADMIN, clients.createClientCatalogue);
router.put('/client-catalogues/:id', protect, ADMIN, clients.updateClientCatalogue);
router.patch('/client-catalogues/:id/status', protect, ADMIN, clients.setClientCatalogueStatus);
router.delete('/client-catalogues/:id', protect, ADMIN, clients.deleteClientCatalogue);

router.get('/settings', protect, ADMIN, misc.getSettings);
router.put('/settings', protect, ADMIN, misc.updateSettings);
router.get('/settings/cloudinary-test', protect, ADMIN, misc.testCloudinary);

export default router;
