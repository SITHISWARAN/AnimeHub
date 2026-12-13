import mongoose from 'mongoose';
import { connectToDatabase } from '../config/db.js';
import { AnimeReview } from '../models/AnimeReview.js';
import { Cart } from '../models/Cart.js';
import { ORDER_STATUSES, Order } from '../models/Order.js';
import { PRODUCT_CATEGORIES, Product } from '../models/Product.js';
import { User } from '../models/User.js';
import { Wishlist } from '../models/Wishlist.js';
import { serializeOrder } from './orderController.js';
import { sendError, sendSuccess } from '../utils/response.js';

const SLUG_PATTERN = /^[a-z0-9-]{2,140}$/;

export const ALLOWED_ORDER_TRANSITIONS = {
  Placed: ['Processing', 'Shipped', 'Cancelled'],
  Processing: ['Shipped', 'Delivered', 'Cancelled'],
  Shipped: ['Delivered', 'Cancelled'],
  Delivered: [],
  Cancelled: [],
};

function slugifyTitle(title) {
  return String(title || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

function isValidImageUrl(url) {
  if (typeof url !== 'string') {
    return false;
  }
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 500) {
    return false;
  }
  if (trimmed.startsWith('/images/')) {
    return /^\/images\/[a-zA-Z0-9/_-]+\.(jpg|jpeg|png|webp)$/i.test(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function serializeAdminProduct(doc, referencedOrderCount = 0) {
  return {
    id: doc._id.toString(),
    title: doc.title,
    slug: doc.slug,
    description: doc.description,
    category: doc.category,
    animeSeries: doc.animeSeries,
    malId: doc.malId ?? null,
    pricePaise: doc.pricePaise,
    stock: doc.stock,
    imageUrl: doc.imageUrl,
    featured: Boolean(doc.featured),
    isActive: Boolean(doc.isActive),
    referencedOrderCount,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function validateProductPayload(body, { partial = false } = {}) {
  const errors = {};
  const data = {};

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: { form: 'Product payload is required.' } };
  }

  if (!partial || body.title !== undefined) {
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (title.length < 2 || title.length > 120) {
      errors.title = 'Title must be between 2 and 120 characters.';
    } else {
      data.title = title;
    }
  }

  if (!partial) {
    const rawSlug =
      typeof body.slug === 'string' && body.slug.trim()
        ? body.slug.trim().toLowerCase()
        : slugifyTitle(data.title);
    if (!SLUG_PATTERN.test(rawSlug)) {
      errors.slug = 'Slug must contain 2–140 lowercase letters, numbers, or hyphens.';
    } else {
      data.slug = rawSlug;
    }
  } else if (body.slug !== undefined) {
    const rawSlug = typeof body.slug === 'string' ? body.slug.trim().toLowerCase() : '';
    if (!SLUG_PATTERN.test(rawSlug)) {
      errors.slug = 'Slug must contain 2–140 lowercase letters, numbers, or hyphens.';
    } else {
      data.slug = rawSlug;
    }
  }

  if (!partial || body.description !== undefined) {
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    if (description.length < 10 || description.length > 1500) {
      errors.description = 'Description must be between 10 and 1500 characters.';
    } else {
      data.description = description;
    }
  }

  if (!partial || body.category !== undefined) {
    const category = typeof body.category === 'string' ? body.category.trim() : '';
    if (!PRODUCT_CATEGORIES.includes(category)) {
      errors.category = `Category must be one of: ${PRODUCT_CATEGORIES.join(', ')}.`;
    } else {
      data.category = category;
    }
  }

  if (!partial || body.animeSeries !== undefined) {
    const animeSeries = typeof body.animeSeries === 'string' ? body.animeSeries.trim() : '';
    if (animeSeries.length < 2 || animeSeries.length > 120) {
      errors.animeSeries = 'Anime series must be between 2 and 120 characters.';
    } else {
      data.animeSeries = animeSeries;
    }
  }

  if (body.malId !== undefined) {
    if (body.malId === null || body.malId === '') {
      data.malId = null;
    } else if (Number.isInteger(body.malId) && body.malId >= 1 && body.malId <= 99999999) {
      data.malId = body.malId;
    } else {
      errors.malId = 'MAL ID must be a positive integer or empty.';
    }
  }

  if (!partial || body.pricePaise !== undefined) {
    const pricePaise = body.pricePaise;
    if (!Number.isInteger(pricePaise) || pricePaise < 100 || pricePaise > 100000000) {
      errors.pricePaise = 'Price must be a whole integer in paise between ₹1.00 and ₹10,00,000.00.';
    } else {
      data.pricePaise = pricePaise;
    }
  }

  if (!partial || body.stock !== undefined) {
    const stock = body.stock;
    if (!Number.isInteger(stock) || stock < 0 || stock > 10000) {
      errors.stock = 'Stock must be a whole integer between 0 and 10,000.';
    } else {
      data.stock = stock;
    }
  }

  if (!partial || body.imageUrl !== undefined) {
    const imageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
    if (!isValidImageUrl(imageUrl)) {
      errors.imageUrl =
        'Image URL must be a valid /images/... path or an HTTPS image URL.';
    } else {
      data.imageUrl = imageUrl;
    }
  }

  if (body.featured !== undefined) {
    if (typeof body.featured !== 'boolean') {
      errors.featured = 'featured must be a boolean.';
    } else {
      data.featured = body.featured;
    }
  }

  if (body.isActive !== undefined) {
    if (typeof body.isActive !== 'boolean') {
      errors.isActive = 'isActive must be a boolean.';
    } else {
      data.isActive = body.isActive;
    }
  }

  if (partial && Object.keys(data).length === 0 && Object.keys(errors).length === 0) {
    errors.form = 'At least one updatable field must be provided.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data,
  };
}

export async function getAdminSummary(_req, res, next) {
  try {
    await connectToDatabase();

    const [
      totalProducts,
      activeProducts,
      lowStockProducts,
      totalUsers,
      totalReviews,
      orderStats,
    ] = await Promise.all([
      Product.countDocuments(),
      Product.countDocuments({ isActive: true }),
      Product.countDocuments({ isActive: true, stock: { $lte: 5 } }),
      User.countDocuments(),
      AnimeReview.countDocuments(),
      Order.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            revenuePaise: { $sum: '$totalPaise' },
          },
        },
      ]),
    ]);

    const ordersByStatus = {};
    for (const status of ORDER_STATUSES) {
      ordersByStatus[status] = 0;
    }

    let totalOrders = 0;
    let totalSimulatedRevenuePaise = 0;

    for (const row of orderStats) {
      totalOrders += row.count;
      if (row._id in ordersByStatus) {
        ordersByStatus[row._id] = row.count;
      }
      if (row._id !== 'Cancelled') {
        totalSimulatedRevenuePaise += row.revenuePaise;
      }
    }

    res.setHeader('Cache-Control', 'no-store');
    return sendSuccess(res, {
      summary: {
        totalProducts,
        activeProducts,
        inactiveProducts: Math.max(0, totalProducts - activeProducts),
        lowStockProducts,
        totalOrders,
        ordersByStatus,
        totalSimulatedRevenuePaise,
        totalUsers,
        totalReviews,
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function listAdminProducts(req, res, next) {
  try {
    await connectToDatabase();

    const filter = {};
    if (req.query.status === 'active') {
      filter.isActive = true;
    } else if (req.query.status === 'inactive') {
      filter.isActive = false;
    }

    if (typeof req.query.category === 'string' && PRODUCT_CATEGORIES.includes(req.query.category)) {
      filter.category = req.query.category;
    }

    const [products, refCounts] = await Promise.all([
      Product.find(filter).sort({ createdAt: -1 }).lean(),
      Order.aggregate([
        { $unwind: '$items' },
        { $group: { _id: '$items.product', count: { $sum: 1 } } },
      ]),
    ]);

    const refMap = new Map(refCounts.map((row) => [row._id.toString(), row.count]));

    res.setHeader('Cache-Control', 'no-store');
    return sendSuccess(res, {
      items: products.map((doc) => serializeAdminProduct(doc, refMap.get(doc._id.toString()) || 0)),
      categories: PRODUCT_CATEGORIES,
    });
  } catch (error) {
    return next(error);
  }
}

export async function createAdminProduct(req, res, next) {
  const validation = validateProductPayload(req.body, { partial: false });
  if (!validation.valid) {
    return sendError(res, 400, 'VALIDATION_ERROR', 'Please review the highlighted product fields.', {
      fields: validation.errors,
    });
  }

  try {
    await connectToDatabase();

    const existingSlug = await Product.findOne({ slug: validation.data.slug }).lean();
    if (existingSlug) {
      return sendError(res, 409, 'SLUG_IN_USE', 'A product with this URL slug already exists.', {
        fields: { slug: 'Choose a unique URL slug.' },
      });
    }

    const created = await Product.create({
      ...validation.data,
      featured: validation.data.featured ?? false,
      isActive: validation.data.isActive ?? true,
    });

    return sendSuccess(res, { product: serializeAdminProduct(created, 0) }, 201);
  } catch (error) {
    if (error?.code === 11000) {
      return sendError(res, 409, 'SLUG_IN_USE', 'A product with this URL slug already exists.');
    }
    return next(error);
  }
}

export async function updateAdminProduct(req, res, next) {
  const productId = typeof req.params.productId === 'string' ? req.params.productId.trim() : '';
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    return sendError(res, 400, 'INVALID_PRODUCT_ID', 'Product identifier is invalid.');
  }

  const validation = validateProductPayload(req.body, { partial: true });
  if (!validation.valid) {
    return sendError(res, 400, 'VALIDATION_ERROR', 'Please review the highlighted product fields.', {
      fields: validation.errors,
    });
  }

  try {
    await connectToDatabase();

    const product = await Product.findById(productId);
    if (!product) {
      return sendError(res, 404, 'PRODUCT_NOT_FOUND', 'Merchandise item was not found.');
    }

    if (validation.data.slug && validation.data.slug !== product.slug) {
      const slugConflict = await Product.findOne({
        slug: validation.data.slug,
        _id: { $ne: product._id },
      }).lean();
      if (slugConflict) {
        return sendError(res, 409, 'SLUG_IN_USE', 'A product with this URL slug already exists.', {
          fields: { slug: 'Choose a unique URL slug.' },
        });
      }
    }

    Object.assign(product, validation.data);
    await product.save();

    const referencedOrderCount = await Order.countDocuments({ 'items.product': product._id });

    return sendSuccess(res, {
      product: serializeAdminProduct(product, referencedOrderCount),
    });
  } catch (error) {
    if (error?.code === 11000) {
      return sendError(res, 409, 'SLUG_IN_USE', 'A product with this URL slug already exists.');
    }
    return next(error);
  }
}

export async function deleteOrDeactivateAdminProduct(req, res, next) {
  const productId = typeof req.params.productId === 'string' ? req.params.productId.trim() : '';
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    return sendError(res, 400, 'INVALID_PRODUCT_ID', 'Product identifier is invalid.');
  }

  try {
    await connectToDatabase();

    const product = await Product.findById(productId);
    if (!product) {
      return sendError(res, 404, 'PRODUCT_NOT_FOUND', 'Merchandise item was not found.');
    }

    const referencedOrderCount = await Order.countDocuments({ 'items.product': product._id });
    if (referencedOrderCount > 0 || req.query.mode === 'deactivate') {
      product.isActive = false;
      await product.save();
      return sendSuccess(res, {
        action: 'deactivated',
        product: serializeAdminProduct(product, referencedOrderCount),
        message:
          referencedOrderCount > 0
            ? 'This product is referenced by existing orders and was deactivated instead of permanently deleted.'
            : 'Product deactivated from the storefront.',
      });
    }

    await Promise.all([
      Cart.updateMany({}, { $pull: { items: { product: product._id } } }),
      Wishlist.updateMany({}, { $pull: { products: product._id } }),
      product.deleteOne(),
    ]);

    return sendSuccess(res, {
      action: 'deleted',
      deletedId: productId,
      message: 'Unreferenced product permanently deleted.',
    });
  } catch (error) {
    return next(error);
  }
}

export async function listAdminOrders(req, res, next) {
  const filter = {};
  if (req.query.status !== undefined && req.query.status !== '') {
    const rawStatus = String(req.query.status).trim();
    if (!ORDER_STATUSES.includes(rawStatus)) {
      return sendError(
        res,
        400,
        'VALIDATION_ERROR',
        `status must be one of: ${ORDER_STATUSES.join(', ')}.`
      );
    }
    filter.status = rawStatus;
  }

  try {
    await connectToDatabase();

    const orders = await Order.find(filter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .lean();

    res.setHeader('Cache-Control', 'no-store');
    return sendSuccess(res, {
      orders: orders.map((order) => serializeOrder(order, { includeCustomer: true })),
      statuses: ORDER_STATUSES,
      allowedTransitions: ALLOWED_ORDER_TRANSITIONS,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateAdminOrderStatus(req, res, next) {
  const orderId = typeof req.params.orderId === 'string' ? req.params.orderId.trim() : '';
  const targetStatus = typeof req.body?.status === 'string' ? req.body.status.trim() : '';

  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    return sendError(res, 400, 'INVALID_ORDER_ID', 'Order identifier is invalid.');
  }

  if (!ORDER_STATUSES.includes(targetStatus)) {
    return sendError(
      res,
      400,
      'INVALID_ORDER_STATUS',
      `Order status must be one of: ${ORDER_STATUSES.join(', ')}.`
    );
  }

  try {
    await connectToDatabase();

    const order = await Order.findById(orderId);
    if (!order) {
      return sendError(res, 404, 'ORDER_NOT_FOUND', 'Order was not found.');
    }

    if (order.status === targetStatus) {
      await order.populate('user', 'name email');
      return sendSuccess(res, {
        order: serializeOrder(order, { includeCustomer: true }),
      });
    }

    const allowedNext = ALLOWED_ORDER_TRANSITIONS[order.status] || [];
    if (!allowedNext.includes(targetStatus)) {
      return sendError(
        res,
        400,
        'INVALID_STATUS_TRANSITION',
        `Cannot transition order from "${order.status}" to "${targetStatus}".`
      );
    }

    // Restore stock atomically if transitioning into Cancelled from an active status
    if (targetStatus === 'Cancelled') {
      const session = await mongoose.startSession();
      let transitionInvalid = false;
      let lockedStatus = order.status;
      try {
        await session.withTransaction(async () => {
          const lockedOrder = await Order.findById(orderId).session(session);
          if (!lockedOrder || lockedOrder.status === 'Cancelled') {
            return;
          }
          const lockedAllowed = ALLOWED_ORDER_TRANSITIONS[lockedOrder.status] || [];
          if (!lockedAllowed.includes('Cancelled')) {
            transitionInvalid = true;
            lockedStatus = lockedOrder.status;
            return;
          }
          for (const item of lockedOrder.items) {
            await Product.updateOne(
              { _id: item.product },
              { $inc: { stock: item.quantity } },
              { session }
            );
          }
          lockedOrder.status = 'Cancelled';
          await lockedOrder.save({ session });
        });
      } catch (txError) {
        const msg = String(txError?.message || '');
        if (
          txError?.code === 20 ||
          msg.includes('Transaction numbers are only allowed on a replica set') ||
          msg.includes('replica set member or mongos')
        ) {
          return sendError(
            res,
            503,
            'TRANSACTIONS_UNAVAILABLE',
            'Atomic order cancellation requires a replica-set MongoDB deployment (such as MongoDB Atlas).'
          );
        }
        throw txError;
      } finally {
        await session.endSession();
      }

      if (transitionInvalid) {
        return sendError(
          res,
          400,
          'INVALID_STATUS_TRANSITION',
          `Cannot transition order from "${lockedStatus}" to "Cancelled".`
        );
      }
    } else {
      order.status = targetStatus;
      await order.save();
    }

    const refreshed = await Order.findById(orderId).populate('user', 'name email').lean();
    return sendSuccess(res, {
      order: serializeOrder(refreshed, { includeCustomer: true }),
    });
  } catch (error) {
    return next(error);
  }
}
