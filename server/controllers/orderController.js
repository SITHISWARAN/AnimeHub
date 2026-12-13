import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { connectToDatabase } from '../config/db.js';
import { Cart } from '../models/Cart.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { hydrateUserCart } from './cartController.js';
import { sendError, sendSuccess } from '../utils/response.js';

const IDEMPOTENCY_PATTERN = /^[A-Za-z0-9_-]{8,128}$/;
const MAX_ITEM_QUANTITY = 20;

const FORBIDDEN_PAYMENT_FIELDS = [
  'cardNumber',
  'cvv',
  'cvc',
  'expiry',
  'upiId',
  'vpa',
  'bankAccount',
  'ifsc',
];

class CheckoutError extends Error {
  constructor(statusCode, code, message, details = null) {
    super(message);
    this.name = 'CheckoutError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.expose = true;
  }
}

function generateOrderNumber() {
  const now = new Date();
  const datePart = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, '0')}${String(
    now.getUTCDate()
  ).padStart(2, '0')}`;
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `AH-${datePart}-${randomPart}`;
}

export function serializeOrder(doc, { includeCustomer = false } = {}) {
  const userObj = doc.user && typeof doc.user === 'object' ? doc.user : null;

  const base = {
    id: doc._id.toString(),
    orderNumber: doc.orderNumber,
    items: (doc.items || []).map((item) => ({
      productId: item.product ? item.product.toString() : '',
      titleSnapshot: item.titleSnapshot,
      slugSnapshot: item.slugSnapshot || '',
      pricePaiseSnapshot: item.pricePaiseSnapshot,
      imageUrlSnapshot: item.imageUrlSnapshot,
      quantity: item.quantity,
      lineTotalPaise:
        Number.isInteger(item.lineTotalPaise)
          ? item.lineTotalPaise
          : item.pricePaiseSnapshot * item.quantity,
    })),
    deliveryDetails: {
      fullName: doc.deliveryDetails?.fullName || '',
      addressLine: doc.deliveryDetails?.addressLine || '',
      city: doc.deliveryDetails?.city || '',
      postalCode: doc.deliveryDetails?.postalCode || '',
    },
    paymentMethod: doc.paymentMethod || 'Simulated Demo Payment',
    paymentStatus: doc.paymentStatus || 'Simulated Paid',
    isDemoOrder: doc.isDemoOrder !== false,
    totalPaise: doc.totalPaise,
    status: doc.status,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };

  if (includeCustomer) {
    base.customer = {
      id: userObj ? userObj._id.toString() : String(doc.user),
      name: userObj?.name || 'AnimeHub Member',
      email: userObj?.email || '',
    };
  }

  return base;
}

function validateCheckoutBody(req) {
  const body = req.body;
  const fieldErrors = {};

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {
      valid: false,
      code: 'VALIDATION_ERROR',
      message: 'Checkout payload is required.',
      fields: { form: 'Checkout payload is required.' },
    };
  }

  // Explicitly refuse any real payment credentials
  for (const forbidden of FORBIDDEN_PAYMENT_FIELDS) {
    if (body[forbidden] !== undefined) {
      return {
        valid: false,
        code: 'REAL_PAYMENT_DISALLOWED',
        message:
          'AnimeHub uses simulated demonstration checkout only and never accepts real payment credentials.',
        fields: { payment: 'Do not submit real payment credentials.' },
      };
    }
  }

  const rawKey =
    typeof req.headers['idempotency-key'] === 'string' && req.headers['idempotency-key'].trim()
      ? req.headers['idempotency-key'].trim()
      : typeof body.idempotencyKey === 'string'
        ? body.idempotencyKey.trim()
        : '';

  if (!IDEMPOTENCY_PATTERN.test(rawKey)) {
    fieldErrors.idempotencyKey =
      'A valid idempotency key (8–128 alphanumeric, hyphen, or underscore characters) is required.';
  }

  const delivery = body.deliveryDetails;
  if (!delivery || typeof delivery !== 'object' || Array.isArray(delivery)) {
    fieldErrors.deliveryDetails = 'Demonstration delivery details are required.';
  } else {
    const fullName = typeof delivery.fullName === 'string' ? delivery.fullName.trim() : '';
    const addressLine = typeof delivery.addressLine === 'string' ? delivery.addressLine.trim() : '';
    const city = typeof delivery.city === 'string' ? delivery.city.trim() : '';
    const postalCode = typeof delivery.postalCode === 'string' ? delivery.postalCode.trim() : '';

    if (fullName.length < 2 || fullName.length > 100) {
      fieldErrors.fullName = 'Recipient name must be between 2 and 100 characters.';
    }
    if (addressLine.length < 5 || addressLine.length > 200) {
      fieldErrors.addressLine = 'Address line must be between 5 and 200 characters.';
    }
    if (city.length < 2 || city.length > 80) {
      fieldErrors.city = 'City must be between 2 and 80 characters.';
    }
    if (!/^[A-Za-z0-9\s-]{4,20}$/.test(postalCode)) {
      fieldErrors.postalCode = 'Postal code must be 4–20 alphanumeric characters.';
    }
  }

  let expectedItems = null;
  if (body.expectedItems !== undefined) {
    if (!Array.isArray(body.expectedItems) || body.expectedItems.length === 0 || body.expectedItems.length > 25) {
      fieldErrors.expectedItems = 'expectedItems must be a non-empty array of up to 25 cart entries.';
    } else {
      const seenIds = new Set();
      const normalizedExpected = [];
      for (const entry of body.expectedItems) {
        const pid = typeof entry?.productId === 'string' ? entry.productId.trim() : '';
        const qty = entry?.quantity;
        if (
          !mongoose.Types.ObjectId.isValid(pid) ||
          seenIds.has(pid) ||
          !Number.isInteger(qty) ||
          qty < 1 ||
          qty > MAX_ITEM_QUANTITY
        ) {
          fieldErrors.expectedItems = 'expectedItems contains an invalid or duplicate cart entry.';
          break;
        }
        seenIds.add(pid);
        normalizedExpected.push({ productId: pid, quantity: qty });
      }
      if (!fieldErrors.expectedItems) {
        expectedItems = normalizedExpected;
      }
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      valid: false,
      code: 'VALIDATION_ERROR',
      message: 'Please review the highlighted checkout fields.',
      fields: fieldErrors,
    };
  }

  return {
    valid: true,
    data: {
      idempotencyKey: rawKey,
      expectedItems,
      deliveryDetails: {
        fullName: body.deliveryDetails.fullName.trim(),
        addressLine: body.deliveryDetails.addressLine.trim(),
        city: body.deliveryDetails.city.trim(),
        postalCode: body.deliveryDetails.postalCode.trim(),
      },
    },
  };
}

export function isTransactionUnsupportedError(error) {
  const msg = String(error?.message || '');
  return (
    error?.code === 20 ||
    msg.includes('Transaction numbers are only allowed on a replica set') ||
    msg.includes('replica set member or mongos')
  );
}

async function executeCheckoutInTransaction({
  userId,
  idempotencyKey,
  deliveryDetails,
  expectedItems,
}) {
  const session = await mongoose.startSession();
  let committedOrder = null;
  let idempotentReplay = false;

  try {
    await session.withTransaction(async () => {
      const existing = await Order.findOne({ user: userId, idempotencyKey }).session(session);
      if (existing) {
        committedOrder = existing;
        idempotentReplay = true;
        return;
      }

      const cart = await Cart.findOne({ user: userId }).session(session);
      if (!cart || !Array.isArray(cart.items) || cart.items.length === 0) {
        throw new CheckoutError(
          400,
          'EMPTY_CART',
          'Your shopping cart is empty. Add items before placing a demonstration order.'
        );
      }

      const cartQtyMap = new Map(
        cart.items.map((entry) => [entry.product.toString(), entry.quantity])
      );

      let purchaseEntries;
      if (expectedItems && expectedItems.length > 0) {
        // Verify every item confirmed by the user is still present in their cart with at least the confirmed quantity.
        // Any newly added unrelated items in the cart are intentionally excluded from this order and preserved in the cart.
        for (const expected of expectedItems) {
          const currentCartQty = cartQtyMap.get(expected.productId) || 0;
          if (currentCartQty < expected.quantity) {
            throw new CheckoutError(
              409,
              'CART_CHANGED',
              'Your shopping cart changed before checkout completed. Please review your updated cart and try again.'
            );
          }
        }
        purchaseEntries = expectedItems.map((entry) => ({
          productId: entry.productId,
          quantity: entry.quantity,
        }));
      } else {
        purchaseEntries = cart.items.map((entry) => ({
          productId: entry.product.toString(),
          quantity: entry.quantity,
        }));
      }

      // Sort purchase items by productId to establish a deterministic lock order across concurrent checkouts
      const sortedEntries = [...purchaseEntries].sort((a, b) =>
        a.productId.localeCompare(b.productId)
      );

      const productIds = sortedEntries.map((entry) => entry.productId);
      const products = await Product.find({ _id: { $in: productIds } }).session(session);
      const productMap = new Map(products.map((doc) => [doc._id.toString(), doc]));

      const orderItems = [];
      let totalPaise = 0;

      // Validate all items first before applying conditional decrements
      for (const entry of sortedEntries) {
        const product = productMap.get(entry.productId);

        if (!product || !product.isActive) {
          throw new CheckoutError(
            409,
            'PRODUCT_UNAVAILABLE',
            'One or more items in your cart are no longer available. Please review your cart.'
          );
        }

        if (!Number.isInteger(entry.quantity) || entry.quantity < 1 || entry.quantity > MAX_ITEM_QUANTITY) {
          throw new CheckoutError(
            400,
            'INVALID_CART_QUANTITY',
            `Invalid quantity for "${product.title}".`
          );
        }

        if (product.stock < entry.quantity) {
          throw new CheckoutError(
            409,
            'INSUFFICIENT_STOCK',
            `Only ${product.stock} unit${product.stock === 1 ? '' : 's'} remaining for "${product.title}". Please adjust your cart.`,
            { productId: entry.productId, availableStock: product.stock }
          );
        }
      }

      // Apply conditional stock decrements inside the ACID transaction
      for (const entry of sortedEntries) {
        const product = productMap.get(entry.productId);

        const updatedProduct = await Product.findOneAndUpdate(
          {
            _id: product._id,
            isActive: true,
            stock: { $gte: entry.quantity },
          },
          { $inc: { stock: -entry.quantity } },
          { session, new: true }
        );

        if (!updatedProduct) {
          throw new CheckoutError(
            409,
            'INSUFFICIENT_STOCK',
            `Stock changed while processing "${product.title}". Your cart has been preserved — please review quantities and try again.`,
            { productId: entry.productId }
          );
        }

        const lineTotalPaise = product.pricePaise * entry.quantity;
        totalPaise += lineTotalPaise;

        orderItems.push({
          product: product._id,
          titleSnapshot: product.title,
          slugSnapshot: product.slug,
          pricePaiseSnapshot: product.pricePaise,
          imageUrlSnapshot: product.imageUrl,
          quantity: entry.quantity,
          lineTotalPaise,
        });
      }

      const [created] = await Order.create(
        [
          {
            orderNumber: generateOrderNumber(),
            user: userId,
            idempotencyKey,
            items: orderItems,
            deliveryDetails,
            paymentMethod: 'Simulated Demo Payment',
            paymentStatus: 'Simulated Paid',
            isDemoOrder: true,
            totalPaise,
            status: 'Placed',
          },
        ],
        { session }
      );

      // Deduct only the exact purchased quantities so any newly added items or additional
      // quantities added concurrently in another tab remain intact in the user's cart.
      const purchasedQtyMap = new Map(
        sortedEntries.map((entry) => [entry.productId, entry.quantity])
      );
      const remainingCartItems = [];
      for (const cartEntry of cart.items) {
        const pid = cartEntry.product.toString();
        const purchasedQty = purchasedQtyMap.get(pid) || 0;
        const remainingQty = cartEntry.quantity - purchasedQty;
        if (remainingQty > 0) {
          remainingCartItems.push({
            product: cartEntry.product,
            quantity: remainingQty,
          });
        }
      }

      cart.items = remainingCartItems;
      await cart.save({ session });

      committedOrder = created;
      idempotentReplay = false;
    });
  } finally {
    await session.endSession();
  }

  return { order: committedOrder, idempotentReplay };
}

export async function createOrder(req, res, next) {
  const validation = validateCheckoutBody(req);
  if (!validation.valid) {
    return sendError(res, 400, validation.code, validation.message, {
      fields: validation.fields,
    });
  }

  const { idempotencyKey, deliveryDetails, expectedItems } = validation.data;

  try {
    await connectToDatabase();

    // Fast-path idempotency replay before opening a transaction
    const existingOrder = await Order.findOne({
      user: req.user._id,
      idempotencyKey,
    }).lean();

    if (existingOrder) {
      const updatedCart = await hydrateUserCart(req.user._id);
      res.setHeader('Cache-Control', 'no-store');
      return sendSuccess(
        res,
        {
          order: serializeOrder(existingOrder),
          cart: updatedCart,
          idempotentReplay: true,
        },
        200
      );
    }

    let result;
    try {
      result = await executeCheckoutInTransaction({
        userId: req.user._id,
        idempotencyKey,
        deliveryDetails,
        expectedItems,
      });
    } catch (txError) {
      if (isTransactionUnsupportedError(txError)) {
        return sendError(
          res,
          503,
          'TRANSACTIONS_UNAVAILABLE',
          'Atomic checkout transactions require a replica-set MongoDB deployment (such as MongoDB Atlas). Your cart has been preserved.'
        );
      }
      throw txError;
    }

    const updatedCart = await hydrateUserCart(req.user._id);
    res.setHeader('Cache-Control', 'no-store');
    return sendSuccess(
      res,
      {
        order: serializeOrder(result.order),
        cart: updatedCart,
        idempotentReplay: result.idempotentReplay,
      },
      result.idempotentReplay ? 200 : 201
    );
  } catch (error) {
    // Handle concurrent duplicate-idempotency race (unique index 11000 or Mongo WriteConflict)
    if (error?.code === 11000 || error?.code === 112) {
      const winner = await Order.findOne({
        user: req.user._id,
        idempotencyKey,
      }).lean();
      if (winner) {
        const updatedCart = await hydrateUserCart(req.user._id);
        res.setHeader('Cache-Control', 'no-store');
        return sendSuccess(
          res,
          {
            order: serializeOrder(winner),
            cart: updatedCart,
            idempotentReplay: true,
          },
          200
        );
      }
    }

    if (error instanceof CheckoutError) {
      return sendError(res, error.statusCode, error.code, error.message, error.details);
    }

    return next(error);
  }
}

export async function listMyOrders(req, res, next) {
  try {
    await connectToDatabase();

    const orders = await Order.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .lean();

    res.setHeader('Cache-Control', 'no-store');
    return sendSuccess(res, {
      orders: orders.map((order) => serializeOrder(order)),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getMyOrderById(req, res, next) {
  const rawId = typeof req.params.orderId === 'string' ? req.params.orderId.trim() : '';
  if (!rawId) {
    return sendError(res, 400, 'INVALID_ORDER_ID', 'Order identifier is required.');
  }

  try {
    await connectToDatabase();

    let order = null;
    if (mongoose.Types.ObjectId.isValid(rawId)) {
      order = await Order.findById(rawId).lean();
    } else if (/^AH-\d{8}-[A-F0-9]{6}$/i.test(rawId)) {
      order = await Order.findOne({ orderNumber: rawId.toUpperCase() }).lean();
    } else {
      return sendError(res, 400, 'INVALID_ORDER_ID', 'Order identifier format is invalid.');
    }

    if (!order) {
      return sendError(res, 404, 'ORDER_NOT_FOUND', 'Order was not found.');
    }

    if (order.user.toString() !== req.user._id.toString()) {
      return sendError(
        res,
        403,
        'ORDER_FORBIDDEN',
        'You do not have permission to view this order.'
      );
    }

    res.setHeader('Cache-Control', 'no-store');
    return sendSuccess(res, {
      order: serializeOrder(order),
    });
  } catch (error) {
    return next(error);
  }
}
