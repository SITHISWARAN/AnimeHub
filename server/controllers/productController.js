import mongoose from 'mongoose';
import { connectToDatabase } from '../config/db.js';
import { PRODUCT_CATEGORIES, Product } from '../models/Product.js';
import { sendError, sendSuccess } from '../utils/response.js';

const ALLOWED_SORTS = {
  featured: { featured: -1, createdAt: -1 },
  price_asc: { pricePaise: 1, title: 1 },
  price_desc: { pricePaise: -1, title: 1 },
  newest: { createdAt: -1 },
};

const SLUG_PATTERN = /^[a-z0-9-]{2,140}$/;

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function serializeProduct(doc) {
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
    createdAt: doc.createdAt,
  };
}

export async function listProducts(req, res, next) {
  const errors = [];

  let category = '';
  if (req.query.category !== undefined && req.query.category !== '') {
    const raw = String(req.query.category).trim();
    if (!PRODUCT_CATEGORIES.includes(raw)) {
      errors.push(`category must be one of: ${PRODUCT_CATEGORIES.join(', ')}.`);
    } else {
      category = raw;
    }
  }

  let q = '';
  if (req.query.q !== undefined && req.query.q !== '') {
    if (typeof req.query.q !== 'string') {
      errors.push('q must be a text string.');
    } else {
      const trimmed = req.query.q.trim();
      if (trimmed.length > 80) {
        errors.push('q must be 80 characters or fewer.');
      } else {
        q = trimmed;
      }
    }
  }

  let sortKey = 'featured';
  if (req.query.sort !== undefined && req.query.sort !== '') {
    const raw = String(req.query.sort).trim();
    if (!ALLOWED_SORTS[raw]) {
      errors.push(`sort must be one of: ${Object.keys(ALLOWED_SORTS).join(', ')}.`);
    } else {
      sortKey = raw;
    }
  }

  let page = 1;
  if (req.query.page !== undefined && req.query.page !== '') {
    if (!/^\d+$/.test(String(req.query.page))) {
      errors.push('page must be a positive integer.');
    } else {
      page = Number.parseInt(String(req.query.page), 10);
      if (page < 1 || page > 100) {
        errors.push('page must be between 1 and 100.');
      }
    }
  }

  let limit = 12;
  if (req.query.limit !== undefined && req.query.limit !== '') {
    if (!/^\d+$/.test(String(req.query.limit))) {
      errors.push('limit must be a positive integer.');
    } else {
      limit = Number.parseInt(String(req.query.limit), 10);
      if (limit < 1 || limit > 24) {
        errors.push('limit must be between 1 and 24.');
      }
    }
  }

  if (errors.length > 0) {
    return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid product query parameters.', {
      fields: errors,
    });
  }

  try {
    await connectToDatabase();

    const filter = { isActive: true };
    if (category) {
      filter.category = category;
    }
    if (q) {
      const safeRegex = new RegExp(escapeRegex(q), 'i');
      filter.$or = [
        { title: safeRegex },
        { animeSeries: safeRegex },
        { description: safeRegex },
      ];
    }

    const skip = (page - 1) * limit;
    const [docs, totalItems] = await Promise.all([
      Product.find(filter).sort(ALLOWED_SORTS[sortKey]).skip(skip).limit(limit).lean(),
      Product.countDocuments(filter),
    ]);

    const totalPages = Math.max(1, Math.ceil(totalItems / limit));

    return sendSuccess(res, {
      items: docs.map(serializeProduct),
      categories: PRODUCT_CATEGORIES,
      pagination: {
        page,
        limit,
        totalItems,
        totalPages,
        hasNextPage: page < totalPages,
      },
      filters: {
        category,
        q,
        sort: sortKey,
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function getProductBySlug(req, res, next) {
  const rawSlug = typeof req.params.slug === 'string' ? req.params.slug.trim().toLowerCase() : '';
  if (!SLUG_PATTERN.test(rawSlug)) {
    return sendError(res, 400, 'INVALID_PRODUCT_SLUG', 'Product identifier format is invalid.');
  }

  try {
    await connectToDatabase();

    const product = await Product.findOne({ slug: rawSlug, isActive: true }).lean();
    if (!product) {
      return sendError(res, 404, 'PRODUCT_NOT_FOUND', 'Requested merchandise item was not found.');
    }

    const relatedDocs = await Product.find({
      isActive: true,
      category: product.category,
      _id: { $ne: product._id },
    })
      .sort({ featured: -1, createdAt: -1 })
      .limit(4)
      .lean();

    return sendSuccess(res, {
      product: serializeProduct(product),
      related: relatedDocs.map(serializeProduct),
    });
  } catch (error) {
    return next(error);
  }
}

export async function lookupProductsByIds(req, res, next) {
  const rawIds = req.body?.productIds;
  if (!Array.isArray(rawIds) || rawIds.length > 25) {
    return sendError(
      res,
      400,
      'VALIDATION_ERROR',
      'productIds must be an array of up to 25 valid product IDs.'
    );
  }

  const validIds = [];
  const seen = new Set();
  for (const id of rawIds) {
    if (typeof id === 'string' && mongoose.Types.ObjectId.isValid(id) && !seen.has(id)) {
      seen.add(id);
      validIds.push(id);
    }
  }

  if (validIds.length === 0) {
    return sendSuccess(res, { items: [] });
  }

  try {
    await connectToDatabase();

    const docs = await Product.find({
      _id: { $in: validIds },
      isActive: true,
    }).lean();

    return sendSuccess(res, {
      items: docs.map(serializeProduct),
    });
  } catch (error) {
    return next(error);
  }
}
