import mongoose from 'mongoose';

export const PRODUCT_CATEGORIES = [
  'Figures',
  'Apparel',
  'Artbooks',
  'Soundtracks',
  'Accessories',
];

const productSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 140,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1500,
    },
    category: {
      type: String,
      required: true,
      enum: PRODUCT_CATEGORIES,
    },
    animeSeries: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    malId: {
      type: Number,
      default: null,
      validate: {
        validator: (value) => value === null || (Number.isInteger(value) && value >= 1),
        message: 'malId must be a positive integer when provided.',
      },
    },
    pricePaise: {
      type: Number,
      required: true,
      min: 100,
      validate: {
        validator: Number.isInteger,
        message: 'pricePaise must be stored as an integer in paise.',
      },
    },
    stock: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'stock must be a non-negative integer.',
      },
    },
    imageUrl: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    featured: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

productSchema.index({ category: 1, isActive: 1 });
productSchema.index({ featured: 1, isActive: 1 });

export const Product = mongoose.models.Product || mongoose.model('Product', productSchema);
