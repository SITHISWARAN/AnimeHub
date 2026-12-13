import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, RefreshCw, Star, Trash2 } from 'lucide-react';
import {
  createAnimeReview,
  deleteAnimeReview,
  fetchAnimeReviews,
  updateAnimeReview,
} from '../../api/reviews.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Button, SectionHeader, StatePanel } from '../ui/index.js';

function formatReviewDate(isoDate) {
  if (!isoDate) {
    return '';
  }
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(isoDate));
  } catch {
    return '';
  }
}

function StarRatingDisplay({ rating }) {
  return (
    <div
      className="inline-flex items-center gap-1"
      aria-label={`Rated ${rating} out of 5`}
    >
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          className={`h-3.5 w-3.5 ${
            value <= rating
              ? 'fill-[var(--accent)] text-[var(--accent)]'
              : 'text-[var(--border-strong)]'
          }`}
          aria-hidden="true"
        />
      ))}
      <span className="ml-1 font-mono text-xs text-[var(--text-primary)] tabular-nums">
        {rating}/5
      </span>
    </div>
  );
}

function StarRatingInput({ value, onChange, disabled }) {
  return (
    <div role="radiogroup" aria-label="Select rating from 1 to 5 stars" className="flex items-center gap-1.5">
      {[1, 2, 3, 4, 5].map((star) => {
        const selected = star <= value;
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
            disabled={disabled}
            onClick={() => onChange(star)}
            className={`inline-flex h-10 w-10 items-center justify-center border transition-colors duration-150 cursor-pointer disabled:opacity-50 ${
              value === star
                ? 'border-[var(--accent)] bg-[var(--bg-subtle)]'
                : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]'
            }`}
          >
            <Star
              className={`h-4 w-4 ${
                selected
                  ? 'fill-[var(--accent)] text-[var(--accent)]'
                  : 'text-[var(--text-muted)]'
              }`}
              aria-hidden="true"
            />
          </button>
        );
      })}
      <span className="ml-2 font-mono text-xs text-[var(--text-secondary)] tabular-nums">
        {value ? `${value} / 5` : 'Select rating'}
      </span>
    </div>
  );
}

function ReviewForm({
  initialRating = 5,
  initialTitle = '',
  initialComment = '',
  submitLabel,
  submitting,
  error,
  fieldErrors = {},
  onSubmit,
  onCancel,
}) {
  const [rating, setRating] = useState(initialRating);
  const [title, setTitle] = useState(initialTitle);
  const [comment, setComment] = useState(initialComment);
  const [localError, setLocalError] = useState(null);

  const handleSubmit = (event) => {
    event.preventDefault();
    setLocalError(null);

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      setLocalError('Please choose a rating between 1 and 5 stars.');
      return;
    }

    const trimmedComment = comment.trim();
    if (trimmedComment.length < 10) {
      setLocalError('Review comment must be at least 10 characters long.');
      return;
    }

    onSubmit({
      rating,
      title: title.trim(),
      comment: trimmedComment,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div className="space-y-2">
        <label className="block text-xs font-semibold text-[var(--text-primary)]">
          Your Rating
        </label>
        <StarRatingInput value={rating} onChange={setRating} disabled={submitting} />
        {fieldErrors.rating ? (
          <p className="text-xs text-[var(--danger)]">{fieldErrors.rating}</p>
        ) : null}
      </div>

      <div className="space-y-2">
        <label
          htmlFor="review-headline"
          className="block text-xs font-semibold text-[var(--text-primary)]"
        >
          Headline <span className="font-normal text-[var(--text-muted)]">(optional)</span>
        </label>
        <input
          id="review-headline"
          type="text"
          maxLength={120}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={submitting}
          placeholder="Summarize your impression in a few words"
          className="w-full min-h-11 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)]"
        />
        {fieldErrors.title ? (
          <p className="text-xs text-[var(--danger)]">{fieldErrors.title}</p>
        ) : null}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="review-comment"
            className="block text-xs font-semibold text-[var(--text-primary)]"
          >
            Written Review
          </label>
          <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
            {comment.trim().length} / 1500
          </span>
        </div>
        <textarea
          id="review-comment"
          rows={4}
          maxLength={1500}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          disabled={submitting}
          placeholder="Share what stood out about the story, animation, pacing, or soundtrack (minimum 10 characters)."
          className="w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)]"
        />
        {fieldErrors.comment ? (
          <p className="text-xs text-[var(--danger)]">{fieldErrors.comment}</p>
        ) : null}
      </div>

      {localError || error ? (
        <div
          role="alert"
          className="border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-4 py-3 text-xs leading-relaxed text-[var(--danger)]"
        >
          {localError || error}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Saving…' : submitLabel}
        </Button>
        {onCancel ? (
          <Button type="button" variant="secondary" disabled={submitting} onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );
}

export function AnimeReviewsSection({ malId, animeTitle }) {
  const { user, isAuthenticated, authLoading } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState({ averageRating: null, reviewCount: 0 });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);
  const [formFieldErrors, setFormFieldErrors] = useState({});

  const [editingId, setEditingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [actionError, setActionError] = useState(null);

  const loadReviews = useCallback(
    async ({ signal } = {}) => {
      if (!malId) {
        return;
      }
      setLoading(true);
      setLoadError(null);

      try {
        const data = await fetchAnimeReviews(malId, { signal });
        setReviews(data.reviews || []);
        setSummary(data.summary || { averageRating: null, reviewCount: 0 });
      } catch (err) {
        if (err?.name === 'AbortError') {
          return;
        }
        setLoadError(err?.message || 'Unable to load community reviews right now.');
      } finally {
        setLoading(false);
      }
    },
    [malId]
  );

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      loadReviews({ signal: controller.signal });
    }, 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [loadReviews]);

  const userReview = useMemo(() => {
    if (!user?.id) {
      return null;
    }
    return reviews.find((review) => review.user?.id === user.id) || null;
  }, [reviews, user]);

  const handleCreate = async (values) => {
    setSubmitting(true);
    setFormError(null);
    setFormFieldErrors({});
    try {
      await createAnimeReview(malId, values);
      await loadReviews();
    } catch (err) {
      setFormError(err?.message || 'Unable to publish review.');
      setFormFieldErrors(err?.details?.fields || {});
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (reviewId, values) => {
    setSubmitting(true);
    setFormError(null);
    setFormFieldErrors({});
    try {
      await updateAnimeReview(reviewId, values);
      setEditingId(null);
      await loadReviews();
    } catch (err) {
      setFormError(err?.message || 'Unable to update review.');
      setFormFieldErrors(err?.details?.fields || {});
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (reviewId) => {
    setDeletingId(reviewId);
    setActionError(null);
    try {
      await deleteAnimeReview(reviewId);
      setConfirmDeleteId(null);
      if (editingId === reviewId) {
        setEditingId(null);
      }
      await loadReviews();
    } catch (err) {
      setActionError(err?.message || 'Unable to delete review.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeader
          eyebrow="AnimeHub Community Reviews"
          title="Reader Ratings & Impressions"
          description={`Community ratings persisted in MongoDB for ${animeTitle || 'this title'}, distinct from external AniList scores.`}
        />

        <div className="flex items-baseline gap-6 border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-3.5 shrink-0">
          <div>
            <p className="font-mono text-[11px] text-[var(--text-muted)]">Community Average</p>
            <p className="mt-0.5 font-mono text-lg font-medium text-[var(--text-primary)] tabular-nums">
              {summary.averageRating !== null ? `${summary.averageRating.toFixed(2)} / 5` : 'No ratings'}
            </p>
          </div>
          <div className="border-l border-[var(--border-hairline)] pl-6">
            <p className="font-mono text-[11px] text-[var(--text-muted)]">Reviews</p>
            <p className="mt-0.5 font-mono text-lg font-medium text-[var(--text-primary)] tabular-nums">
              {summary.reviewCount}
            </p>
          </div>
        </div>
      </div>

      {actionError ? (
        <div
          role="alert"
          className="border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-4 py-3 text-xs text-[var(--danger)]"
        >
          {actionError}
        </div>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
            {authLoading ? (
              <p className="text-sm text-[var(--text-muted)]">Checking account status…</p>
            ) : !isAuthenticated ? (
              <div className="space-y-4">
                <p className="font-mono text-xs text-[var(--text-muted)]">Member Reviews</p>
                <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  Sign in to write a review
                </h3>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  Signed-in AnimeHub members can rate this anime from 1 to 5 stars, publish a
                  written impression, and edit or delete their review at any time.
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <Link
                    to="/login"
                    className="inline-flex min-h-10 items-center bg-[var(--accent)] px-5 py-2 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] transition-colors"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/register"
                    className="inline-flex min-h-10 items-center border border-[var(--border-strong)] px-5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
                  >
                    Create account
                  </Link>
                </div>
              </div>
            ) : userReview ? (
              <div className="space-y-4">
                <p className="font-mono text-xs text-[var(--text-muted)]">Your Review</p>
                <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  You have already reviewed this title
                </h3>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  Each member may keep one active review per anime title. You can update or remove
                  your published review from the list.
                </p>
                {editingId !== userReview.id ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setFormError(null);
                      setFormFieldErrors({});
                      setEditingId(userReview.id);
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit your review
                  </Button>
                ) : null}
              </div>
            ) : (
              <div className="space-y-5">
                <div>
                  <p className="font-mono text-xs text-[var(--text-muted)]">Publish Review</p>
                  <h3 className="mt-1 font-display text-lg font-semibold text-[var(--text-primary)]">
                    Rate &amp; Review this Anime
                  </h3>
                </div>
                <ReviewForm
                  submitLabel="Publish Review"
                  submitting={submitting}
                  error={formError}
                  fieldErrors={formFieldErrors}
                  onSubmit={handleCreate}
                />
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7">
          {loading ? (
            <div className="space-y-4 animate-pulse" aria-label="Loading community reviews">
              {[0, 1].map((idx) => (
                <div
                  key={idx}
                  className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-3"
                >
                  <div className="h-4 w-40 bg-[var(--bg-subtle)]" />
                  <div className="h-5 w-64 bg-[var(--bg-subtle)]" />
                  <div className="h-14 w-full bg-[var(--bg-subtle)]" />
                </div>
              ))}
            </div>
          ) : loadError ? (
            <StatePanel
              variant="error"
              title="Unable to load community reviews"
              description={loadError}
              action={
                <Button variant="secondary" onClick={() => loadReviews()}>
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Try again
                </Button>
              }
            />
          ) : reviews.length === 0 ? (
            <StatePanel
              variant="empty"
              title="No community reviews yet"
              description="Be the first AnimeHub member to share a rating and written review for this series."
            />
          ) : (
            <div className="divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
              {reviews.map((review) => {
                const isOwner = Boolean(user?.id && review.user?.id === user.id);
                const isEditing = editingId === review.id;
                const wasEdited =
                  review.updatedAt &&
                  review.createdAt &&
                  new Date(review.updatedAt).getTime() - new Date(review.createdAt).getTime() >
                    1000;

                return (
                  <article key={review.id} className="p-6">
                    {isEditing ? (
                      <div className="space-y-4">
                        <p className="font-mono text-xs text-[var(--text-muted)]">
                          Editing your review
                        </p>
                        <ReviewForm
                          initialRating={review.rating}
                          initialTitle={review.title}
                          initialComment={review.comment}
                          submitLabel="Save Changes"
                          submitting={submitting}
                          error={formError}
                          fieldErrors={formFieldErrors}
                          onSubmit={(values) => handleUpdate(review.id, values)}
                          onCancel={() => {
                            setEditingId(null);
                            setFormError(null);
                            setFormFieldErrors({});
                          }}
                        />
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-3">
                            <span className="text-sm font-semibold text-[var(--text-primary)]">
                              {review.user?.name || 'AnimeHub Member'}
                            </span>
                            <span className="font-mono text-xs text-[var(--text-muted)]">
                              {formatReviewDate(review.createdAt)}
                              {wasEdited ? ' · Edited' : ''}
                            </span>
                          </div>
                          <StarRatingDisplay rating={review.rating} />
                        </div>

                        {review.title ? (
                          <h4 className="font-display text-base font-semibold text-[var(--text-primary)]">
                            {review.title}
                          </h4>
                        ) : null}

                        <p className="text-sm leading-relaxed text-[var(--text-secondary)] whitespace-pre-line">
                          {review.comment}
                        </p>

                        {isOwner ? (
                          <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[var(--border-hairline)]">
                            <button
                              type="button"
                              onClick={() => {
                                setFormError(null);
                                setFormFieldErrors({});
                                setConfirmDeleteId(null);
                                setEditingId(review.id);
                              }}
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              Edit
                            </button>

                            {confirmDeleteId === review.id ? (
                              <div className="flex items-center gap-3">
                                <span className="text-xs text-[var(--danger)]">
                                  Delete this review?
                                </span>
                                <button
                                  type="button"
                                  disabled={deletingId === review.id}
                                  onClick={() => handleDelete(review.id)}
                                  className="text-xs font-semibold text-[var(--danger)] underline underline-offset-4 cursor-pointer disabled:opacity-50"
                                >
                                  {deletingId === review.id ? 'Deleting…' : 'Confirm delete'}
                                </button>
                                <button
                                  type="button"
                                  disabled={deletingId === review.id}
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(review.id)}
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--danger)] cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                Delete
                              </button>
                            )}
                          </div>
                        ) : null}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
