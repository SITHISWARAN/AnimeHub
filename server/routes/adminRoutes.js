import { Router } from 'express';
import {
  createAdminProduct,
  deleteOrDeactivateAdminProduct,
  getAdminSummary,
  listAdminOrders,
  listAdminProducts,
  updateAdminOrderStatus,
  updateAdminProduct,
} from '../controllers/adminController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const adminRoutes = Router();

adminRoutes.use(requireAuth, requireAdmin);

adminRoutes.get('/summary', getAdminSummary);
adminRoutes.get('/products', listAdminProducts);
adminRoutes.post('/products', createAdminProduct);
adminRoutes.patch('/products/:productId', updateAdminProduct);
adminRoutes.delete('/products/:productId', deleteOrDeactivateAdminProduct);
adminRoutes.get('/orders', listAdminOrders);
adminRoutes.patch('/orders/:orderId/status', updateAdminOrderStatus);

export default adminRoutes;
