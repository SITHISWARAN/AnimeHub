import mongoose from 'mongoose';

export const ORDER_STATUSES = [
  'Placed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    titleSnapshot: {
      type: String,
      required: true,
      trim: true,
    },
    slugSnapshot: {
      type: String,
      trim: true,
      default: '',
    },
    pricePaiseSnapshot: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'pricePaiseSnapshot must be an integer in paise.',
      },
    },
    imageUrlSnapshot: {
      type: String,
      required: true,
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      max: 20,
      validate: {
        validator: Number.isInteger,
        message: 'Order item quantity must be a positive integer.',
      },
    },
    lineTotalPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'lineTotalPaise must be an integer in paise.',
      },
    },
  },
  { _id: false }
);

const deliveryDetailsSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    addressLine: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    city: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    postalCode: {
      type: String,
      required: true,
      trim: true,
      maxlength: 20,
    },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    idempotencyKey: {
      type: String,
      required: true,
      trim: true,
      minlength: 8,
      maxlength: 128,
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'Order must contain at least one item.',
      },
    },
    deliveryDetails: {
      type: deliveryDetailsSchema,
      required: true,
    },
    paymentMethod: {
      type: String,
      enum: ['Simulated Demo Payment'],
      default: 'Simulated Demo Payment',
    },
    paymentStatus: {
      type: String,
      enum: ['Simulated Paid'],
      default: 'Simulated Paid',
    },
    isDemoOrder: {
      type: Boolean,
      default: true,
    },
    totalPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'totalPaise must be stored as an integer in paise.',
      },
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'Placed',
    },
  },
  {
    timestamps: true,
  }
);

orderSchema.index({ user: 1, idempotencyKey: 1 }, { unique: true });

export const Order = mongoose.models.Order || mongoose.model('Order', orderSchema);
