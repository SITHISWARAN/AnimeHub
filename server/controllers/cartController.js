import mongoose from 'mongoose';
import { connectToDatabase } from '../config/db.js';
import { Cart } from '../models/Cart.js';
import { Product } from '../models/Product.js';
import { sendError, sendSuccess } from '../utils/response.js';

const MAX_ITEM_QUANTITY = 20;

export async function hydrateUserCart(userId) {
  await connectToDatabase();

  let cart = await Cart.findOne({ user: userId }).populate('items.product');
  if (!cart) {
    return {
      items: [],
      itemCount: 0,
      totalPaise: 0,
      adjusted: false,
    };
  }

  let mutated = false;
  const cleanedItems = [];
  const hydratedItems = [];
  let itemCount = 0;
  let totalPaise = 0;

  for (const entry of cart.items) {
    const product = entry.product;
    if (!product || !product.isActive || product.stock <= 0) {
      mutated = true;
      continue;
    }

    const clampedQty = Math.min(entry.quantity, product.stock, MAX_ITEM_QUANTITY);
    if (clampedQty <= 0) {
      mutated = true;
      continue;
    }

    if (clampedQty !== entry.quantity) {
      mutated = true;
    }

    cleanedItems.push({ product: product._id, quantity: clampedQty });

    const lineTotalPaise = product.pricePaise * clampedQty;
    itemCount += clampedQty;
    totalPaise += lineTotalPaise;

    hydratedItems.push({
      productId: product._id.toString(),
      title: product.title,
      slug: product.slug,
      category: product.category,
      animeSeries: product.animeSeries,
      imageUrl: product.imageUrl,
      pricePaise: product.pricePaise,
      stock: product.stock,
      quantity: clampedQty,
      lineTotalPaise,
    });
  }

  if (mutated) {
    cart.items = cleanedItems;
    await cart.save();
  }

  return {
    items: hydratedItems,
    itemCount,
    totalPaise,
    adjusted: mutated,
  };
}

export async function getCart(req, res, next) {
  try {
    const cart = await hydrateUserCart(req.user._id);
    res.setHeader('Cache-Control', 'no-store');
    return sendSuccess(res, { cart });
  } catch (error) {
    return next(error);
  }
}

export async function addCartItem(req, res, next) {
  const productId = typeof req.body?.productId === 'string' ? req.body.productId.trim() : '';
  const rawQuantity = req.body?.quantity === undefined ? 1 : req.body.quantity;

  if (!mongoose.Types.ObjectId.isValid(productId)) {
    return sendError(res, 400, 'INVALID_PRODUCT_ID', 'A valid productId is required.');
  }

  if (!Number.isInteger(rawQuantity) || rawQuantity < 1 || rawQuantity > MAX_ITEM_QUANTITY) {
    return sendError(
      res,
      400,
      'INVALID_QUANTITY',
      `Quantity must be an integer between 1 and ${MAX_ITEM_QUANTITY}.`
    );
  }

  try {
    await connectToDatabase();

    const product = await Product.findOne({ _id: productId, isActive: true });
    if (!product) {
      return sendError(res, 404, 'PRODUCT_NOT_FOUND', 'Merchandise item was not found.');
    }

    if (product.stock <= 0) {
      return sendError(res, 409, 'OUT_OF_STOCK', 'This item is currently out of stock.');
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = new Cart({ user: req.user._id, items: [] });
    }

    const existing = cart.items.find((entry) => entry.product.toString() === productId);
    const desiredQty = (existing ? existing.quantity : 0) + rawQuantity;
    const maxAllowed = Math.min(product.stock, MAX_ITEM_QUANTITY);

    if (desiredQty > maxAllowed) {
      return sendError(
        res,
        409,
        'INSUFFICIENT_STOCK',
        `Only ${maxAllowed} unit${maxAllowed === 1 ? '' : 's'} can be held in your cart right now.`
      );
    }

    if (existing) {
      existing.quantity = desiredQty;
    } else {
      cart.items.push({ product: product._id, quantity: desiredQty });
    }

    await cart.save();
    const hydrated = await hydrateUserCart(req.user._id);
    return sendSuccess(res, { cart: hydrated }, 200);
  } catch (error) {
    return next(error);
  }
}

export async function updateCartItem(req, res, next) {
  const productId = typeof req.params.productId === 'string' ? req.params.productId.trim() : '';
  const quantity = req.body?.quantity;

  if (!mongoose.Types.ObjectId.isValid(productId)) {
    return sendError(res, 400, 'INVALID_PRODUCT_ID', 'A valid productId is required.');
  }

  if (!Number.isInteger(quantity) || quantity < 0 || quantity > MAX_ITEM_QUANTITY) {
    return sendError(
      res,
      400,
      'INVALID_QUANTITY',
      `Quantity must be an integer between 0 and ${MAX_ITEM_QUANTITY}.`
    );
  }

  try {
    await connectToDatabase();

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return sendError(res, 404, 'CART_ITEM_NOT_FOUND', 'Item is not in your cart.');
    }

    const index = cart.items.findIndex((entry) => entry.product.toString() === productId);
    if (index === -1) {
      return sendError(res, 404, 'CART_ITEM_NOT_FOUND', 'Item is not in your cart.');
    }

    if (quantity === 0) {
      cart.items.splice(index, 1);
      await cart.save();
      const hydrated = await hydrateUserCart(req.user._id);
      return sendSuccess(res, { cart: hydrated });
    }

    const product = await Product.findOne({ _id: productId, isActive: true });
    if (!product || product.stock <= 0) {
      cart.items.splice(index, 1);
      await cart.save();
      return sendError(res, 409, 'OUT_OF_STOCK', 'This item is no longer in stock.');
    }

    const maxAllowed = Math.min(product.stock, MAX_ITEM_QUANTITY);
    if (quantity > maxAllowed) {
      return sendError(
        res,
        409,
        'INSUFFICIENT_STOCK',
        `Only ${maxAllowed} unit${maxAllowed === 1 ? '' : 's'} available.`
      );
    }

    cart.items[index].quantity = quantity;
    await cart.save();

    const hydrated = await hydrateUserCart(req.user._id);
    return sendSuccess(res, { cart: hydrated });
  } catch (error) {
    return next(error);
  }
}

export async function removeCartItem(req, res, next) {
  const productId = typeof req.params.productId === 'string' ? req.params.productId.trim() : '';
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    return sendError(res, 400, 'INVALID_PRODUCT_ID', 'A valid productId is required.');
  }

  try {
    await connectToDatabase();

    await Cart.updateOne(
      { user: req.user._id },
      { $pull: { items: { product: productId } } }
    );

    const hydrated = await hydrateUserCart(req.user._id);
    return sendSuccess(res, { cart: hydrated });
  } catch (error) {
    return next(error);
  }
}

export async function mergeGuestCart(req, res, next) {
  const incomingItems = req.body?.items;
  if (!Array.isArray(incomingItems) || incomingItems.length > 25) {
    return sendError(
      res,
      400,
      'VALIDATION_ERROR',
      'items must be an array of up to 25 cart entries.'
    );
  }

  // Deduplicate incoming guest items by productId using max quantity (idempotent)
  const guestQuantities = new Map();
  for (const raw of incomingItems) {
    if (!raw || typeof raw !== 'object') {
      continue;
    }
    const productId = typeof raw.productId === 'string' ? raw.productId.trim() : '';
    const qty = raw.quantity;
    if (
      !mongoose.Types.ObjectId.isValid(productId) ||
      !Number.isInteger(qty) ||
      qty < 1 ||
      qty > MAX_ITEM_QUANTITY
    ) {
      continue;
    }
    const previous = guestQuantities.get(productId) || 0;
    guestQuantities.set(productId, Math.max(previous, qty));
  }

  try {
    await connectToDatabase();

    if (guestQuantities.size === 0) {
      const hydrated = await hydrateUserCart(req.user._id);
      return sendSuccess(res, { cart: hydrated });
    }

    const validProducts = await Product.find({
      _id: { $in: Array.from(guestQuantities.keys()) },
      isActive: true,
      stock: { $gt: 0 },
    });

    const productMap = new Map(validProducts.map((p) => [p._id.toString(), p]));

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = new Cart({ user: req.user._id, items: [] });
    }

    for (const [productId, guestQty] of guestQuantities.entries()) {
      const product = productMap.get(productId);
      if (!product) {
        continue;
      }

      const maxAllowed = Math.min(product.stock, MAX_ITEM_QUANTITY);
      const existing = cart.items.find((entry) => entry.product.toString() === productId);

      // Idempotent merge: Math.max prevents repeated merge retries from doubling quantities
      const targetQty = Math.min(maxAllowed, Math.max(existing ? existing.quantity : 0, guestQty));
      if (targetQty <= 0) {
        continue;
      }

      if (existing) {
        existing.quantity = targetQty;
      } else {
        cart.items.push({ product: product._id, quantity: targetQty });
      }
    }

    await cart.save();
    const hydrated = await hydrateUserCart(req.user._id);
    return sendSuccess(res, { cart: hydrated });
  } catch (error) {
    return next(error);
  }
}
