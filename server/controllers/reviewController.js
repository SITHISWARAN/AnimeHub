import mongoose from 'mongoose';
import { connectToDatabase } from '../config/db.js';
import { AnimeReview } from '../models/AnimeReview.js';
import {
  AniListServiceError,
  anilistService as defaultAnimeService,
} from '../services/anilistService.js';
import { sendError, sendSuccess } from '../utils/response.js';

function parseMalId(raw) {
  if (typeof raw !== 'string' || !/^\d+$/.test(raw)) {
    return null;
  }
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 99999999) {
    return null;
  }
  return parsed;
}

function validateReviewInput(body) {
  const errors = {};

  if (!body || typeof body !== 'object') {
    return { valid: false, errors: { form: 'Review payload is required.' } };
  }

  const rating = body.rating;
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    errors.rating = 'Rating must be a whole number between 1 and 5.';
  }

  let title = '';
  if (body.title !== undefined && body.title !== null) {
    if (typeof body.title !== 'string') {
      errors.title = 'Review headline must be text.';
    } else {
      title = body.title.trim();
      if (title.length > 120) {
        errors.title = 'Review headline must be 120 characters or fewer.';
      }
    }
  }

  const comment = typeof body.comment === 'string' ? body.comment.trim() : '';
  if (comment.length < 10 || comment.length > 1500) {
    errors.comment = 'Review comment must be between 10 and 1500 characters.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: { rating, title, comment },
  };
}

function serializeReview(doc) {
  const author = doc.user && typeof doc.user === 'object' ? doc.user : null;
  return {
    id: doc._id.toString(),
    malId: doc.malId,
    animeTitle: doc.animeTitle,
    rating: doc.rating,
    title: doc.title || '',
    comment: doc.comment,
    user: {
      id: author ? author._id.toString() : String(doc.user),
      name: author?.name || 'AnimeHub Member',
    },
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export async function listAnimeReviews(req, res, next) {
  const malId = parseMalId(req.params.malId);
  if (!malId) {
    return sendError(res, 400, 'INVALID_ANIME_ID', 'Anime ID must be a positive integer.');
  }

  try {
    await connectToDatabase();

    const reviews = await AnimeReview.find({ malId })
      .populate('user', 'name')
      .sort({ createdAt: -1 })
      .lean();

    const reviewCount = reviews.length;
    const averageRating =
      reviewCount > 0
        ? Number((reviews.reduce((sum, item) => sum + item.rating, 0) / reviewCount).toFixed(2))
        : null;

    return sendSuccess(res, {
      malId,
      summary: {
        averageRating,
        reviewCount,
      },
      reviews: reviews.map(serializeReview),
    });
  } catch (error) {
    return next(error);
  }
}

export async function createAnimeReview(req, res, next) {
  const malId = parseMalId(req.params.malId);
  if (!malId) {
    return sendError(res, 400, 'INVALID_ANIME_ID', 'Anime ID must be a positive integer.');
  }

  const validation = validateReviewInput(req.body);
  if (!validation.valid) {
    return sendError(res, 400, 'VALIDATION_ERROR', 'Please review the highlighted fields.', {
      fields: validation.errors,
    });
  }

  try {
    await connectToDatabase();

    const existing = await AnimeReview.findOne({ user: req.user._id, malId }).lean();
    if (existing) {
      return sendError(
        res,
        409,
        'REVIEW_ALREADY_EXISTS',
        'You have already published a review for this anime. Edit your existing review instead.'
      );
    }

    // Authoritative server-side verification against AniList (never trust client-supplied anime metadata)
    const activeAnimeService = req.app?.locals?.animeService || defaultAnimeService;
    let verifiedAnimeTitle = null;

    try {
      const detailResult = await activeAnimeService.getAnimeDetail(malId);
      verifiedAnimeTitle = detailResult?.data?.anime?.title || null;
    } catch (upstreamError) {
      if (upstreamError instanceof AniListServiceError && upstreamError.statusCode === 404) {
        return sendError(
          res,
          404,
          'ANIME_NOT_FOUND',
          'Cannot publish a review because this anime ID does not exist in AniList.'
        );
      }

      return sendError(
        res,
        503,
        'ANIME_VERIFICATION_UNAVAILABLE',
        'Unable to verify this anime title with AniList right now, so new reviews cannot be saved. Please try again shortly.'
      );
    }

    if (!verifiedAnimeTitle) {
      return sendError(
        res,
        404,
        'ANIME_NOT_FOUND',
        'Cannot publish a review because this anime ID could not be verified.'
      );
    }

    const created = await AnimeReview.create({
      user: req.user._id,
      malId,
      animeTitle: verifiedAnimeTitle,
      rating: validation.data.rating,
      title: validation.data.title,
      comment: validation.data.comment,
    });

    await created.populate('user', 'name');
    return sendSuccess(res, { review: serializeReview(created) }, 201);
  } catch (error) {
    if (error?.code === 11000) {
      return sendError(
        res,
        409,
        'REVIEW_ALREADY_EXISTS',
        'You have already published a review for this anime.'
      );
    }
    return next(error);
  }
}

export async function updateAnimeReview(req, res, next) {
  const reviewId = typeof req.params.reviewId === 'string' ? req.params.reviewId.trim() : '';
  if (!mongoose.Types.ObjectId.isValid(reviewId)) {
    return sendError(res, 400, 'INVALID_REVIEW_ID', 'Review identifier is invalid.');
  }

  const validation = validateReviewInput(req.body);
  if (!validation.valid) {
    return sendError(res, 400, 'VALIDATION_ERROR', 'Please review the highlighted fields.', {
      fields: validation.errors,
    });
  }

  try {
    await connectToDatabase();

    const review = await AnimeReview.findById(reviewId);
    if (!review) {
      return sendError(res, 404, 'REVIEW_NOT_FOUND', 'Review was not found.');
    }

    if (review.user.toString() !== req.user._id.toString()) {
      return sendError(
        res,
        403,
        'REVIEW_FORBIDDEN',
        'You may only edit reviews that you published.'
      );
    }

    review.rating = validation.data.rating;
    review.title = validation.data.title;
    review.comment = validation.data.comment;
    await review.save();
    await review.populate('user', 'name');

    return sendSuccess(res, { review: serializeReview(review) });
  } catch (error) {
    return next(error);
  }
}

export async function deleteAnimeReview(req, res, next) {
  const reviewId = typeof req.params.reviewId === 'string' ? req.params.reviewId.trim() : '';
  if (!mongoose.Types.ObjectId.isValid(reviewId)) {
    return sendError(res, 400, 'INVALID_REVIEW_ID', 'Review identifier is invalid.');
  }

  try {
    await connectToDatabase();

    const review = await AnimeReview.findById(reviewId);
    if (!review) {
      return sendError(res, 404, 'REVIEW_NOT_FOUND', 'Review was not found.');
    }

    if (review.user.toString() !== req.user._id.toString()) {
      return sendError(
        res,
        403,
        'REVIEW_FORBIDDEN',
        'You may only delete reviews that you published.'
      );
    }

    await review.deleteOne();
    return sendSuccess(res, { deletedId: reviewId });
  } catch (error) {
    return next(error);
  }
}
