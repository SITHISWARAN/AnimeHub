import mongoose from 'mongoose';
import { connectToDatabase } from '../config/db.js';
import { Cart } from '../models/Cart.js';
import { Product } from '../models/Product.js';
import { Wishlist } from '../models/Wishlist.js';
import { hydrateUserCart } from './cartController.js';
import { sendError, sendSuccess } from '../utils/response.js';

async function hydrateUserWishlist(userId) {
  await connectToDatabase();

  const wishlist = await Wishlist.findOne({ user: userId }).populate('products');
  if (!wishlist) {
    return {
      items: [],
      productIds: [],
    };
  }

  const activeProducts = [];
  const activeIds = [];
  let mutated = false;

  for (const product of wishlist.products) {
    if (!product || !product.isActive) {
      mutated = true;
      continue;
    }

    const id = product._id.toString();
    if (activeIds.includes(id)) {
      mutated = true;
      continue;
    }

    activeIds.push(id);
    activeProducts.push({
      id,
      title: product.title,
      slug: product.slug,
      category: product.category,
      animeSeries: product.animeSeries,
      pricePaise: product.pricePaise,
      stock: product.stock,
      imageUrl: product.imageUrl,
    });
  }

  if (mutated) {
    wishlist.products = activeIds;
    await wishlist.save();
  }

  return {
    items: activeProducts,
    productIds: activeIds,
  };
}

export async function getWishlist(req, res, next) {
  try {
    const wishlist = await hydrateUserWishlist(req.user._id);
    res.setHeader('Cache-Control', 'no-store');
    return sendSuccess(res, { wishlist });
  } catch (error) {
    return next(error);
  }
}

export async function addToWishlist(req, res, next) {
  const productId = typeof req.params.productId === 'string' ? req.params.productId.trim() : '';
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    return sendError(res, 400, 'INVALID_PRODUCT_ID', 'A valid productId is required.');
  }

  try {
    await connectToDatabase();

    const product = await Product.findOne({ _id: productId, isActive: true }).lean();
    if (!product) {
      return sendError(res, 404, 'PRODUCT_NOT_FOUND', 'Merchandise item was not found.');
    }

    await Wishlist.updateOne(
      { user: req.user._id },
      { $addToSet: { products: product._id } },
      { upsert: true }
    );

    const wishlist = await hydrateUserWishlist(req.user._id);
    return sendSuccess(res, { wishlist });
  } catch (error) {
    return next(error);
  }
}

export async function removeFromWishlist(req, res, next) {
  const productId = typeof req.params.productId === 'string' ? req.params.productId.trim() : '';
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    return sendError(res, 400, 'INVALID_PRODUCT_ID', 'A valid productId is required.');
  }

  try {
    await connectToDatabase();

    await Wishlist.updateOne(
      { user: req.user._id },
      { $pull: { products: productId } }
    );

    const wishlist = await hydrateUserWishlist(req.user._id);
    return sendSuccess(res, { wishlist });
  } catch (error) {
    return next(error);
  }
}

export async function mergeGuestWishlist(req, res, next) {
  const rawIds = req.body?.productIds;
  if (!Array.isArray(rawIds)) {
    return sendError(res, 400, 'VALIDATION_ERROR', 'productIds must be an array.');
  }

  if (rawIds.length > 50) {
    return sendError(
      res,
      400,
      'VALIDATION_ERROR',
      'At most 50 wishlist items can be merged at once.'
    );
  }

  const validUniqueIds = [];
  const seen = new Set();
  for (const raw of rawIds) {
    if (typeof raw !== 'string') {
      continue;
    }
    const id = raw.trim();
    if (!mongoose.Types.ObjectId.isValid(id) || seen.has(id)) {
      continue;
    }
    seen.add(id);
    validUniqueIds.push(id);
  }

  try {
    await connectToDatabase();

    if (validUniqueIds.length > 0) {
      const activeProducts = await Product.find({
        _id: { $in: validUniqueIds },
        isActive: true,
      })
        .select('_id')
        .lean();

      const activeObjectIds = activeProducts.map((product) => product._id);
      if (activeObjectIds.length > 0) {
        await Wishlist.updateOne(
          { user: req.user._id },
          { $addToSet: { products: { $each: activeObjectIds } } },
          { upsert: true }
        );
      }
    }

    const wishlist = await hydrateUserWishlist(req.user._id);
    return sendSuccess(res, { wishlist });
  } catch (error) {
    return next(error);
  }
}

export async function moveWishlistItemToCart(req, res, next) {
  const productId = typeof req.params.productId === 'string' ? req.params.productId.trim() : '';
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    return sendError(res, 400, 'INVALID_PRODUCT_ID', 'A valid productId is required.');
  }

  try {
    await connectToDatabase();

    const product = await Product.findOne({ _id: productId, isActive: true });
    if (!product) {
      return sendError(res, 404, 'PRODUCT_NOT_FOUND', 'Merchandise item was not found.');
    }

    if (product.stock <= 0) {
      return sendError(
        res,
        409,
        'OUT_OF_STOCK',
        'This item is currently out of stock and cannot be moved to your cart.'
      );
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = new Cart({ user: req.user._id, items: [] });
    }

    const existing = cart.items.find((entry) => entry.product.toString() === productId);
    const maxAllowed = Math.min(product.stock, 20);
    if (existing) {
      existing.quantity = Math.min(maxAllowed, existing.quantity + 1);
    } else {
      cart.items.push({ product: product._id, quantity: 1 });
    }
    await cart.save();

    await Wishlist.updateOne(
      { user: req.user._id },
      { $pull: { products: product._id } }
    );

    const [wishlist, hydratedCart] = await Promise.all([
      hydrateUserWishlist(req.user._id),
      hydrateUserCart(req.user._id),
    ]);

    return sendSuccess(res, { wishlist, cart: hydratedCart });
  } catch (error) {
    return next(error);
  }
}
