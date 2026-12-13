import { Router } from 'express';
import { createOrder, getMyOrderById, listMyOrders } from '../controllers/orderController.js';
import { requireAuth } from '../middleware/auth.js';

const orderRoutes = Router();

orderRoutes.use(requireAuth);
orderRoutes.get('/', listMyOrders);
orderRoutes.post('/', createOrder);
orderRoutes.get('/:orderId', getMyOrderById);

export default orderRoutes;
