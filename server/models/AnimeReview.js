import mongoose from 'mongoose';

const animeReviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    malId: {
      type: Number,
      required: true,
      min: 1,
      index: true,
      validate: {
        validator: Number.isInteger,
        message: 'malId must be a positive integer.',
      },
    },
    animeTitle: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: {
        validator: Number.isInteger,
        message: 'rating must be an integer between 1 and 5.',
      },
    },
    title: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    comment: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 1500,
    },
  },
  {
    timestamps: true,
  }
);

animeReviewSchema.index({ user: 1, malId: 1 }, { unique: true });

export const AnimeReview =
  mongoose.models.AnimeReview || mongoose.model('AnimeReview', animeReviewSchema);
