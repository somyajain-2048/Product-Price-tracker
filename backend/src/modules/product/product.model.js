import mongoose from "mongoose";

const priceHistorySchema = new mongoose.Schema({
  price: Number,
  date: {
    type: Date,
    default: Date.now,
  },
});

const variantOptionSchema = new mongoose.Schema(
  {
    label: { type: String, required: true },
    selected: { type: Boolean, default: false },
    available: { type: Boolean, default: true },
  },
  { _id: false },
);

const productSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    title: {
      type: String,
      required: true,
    },

    url: {
      type: String,
      required: true,
    },

    normalizedUrl: {
      type: String,
      default: "",
    },

    currentPrice: {
      type: Number,
      required: true,
    },

    image: {
      type: String,
      default: "",
    },

    site: {
      type: String,
      required: true,
    },

    priceHistory: [priceHistorySchema],

    lowestPrice: {
      type: Number,
      default: 0,
    },

    isFavorite: {
      type: Boolean,
      default: false,
    },

    targetPrice: {
      type: Number,
      default: null,
    },

    targetAlertSentAt: {
      type: Date,
      default: null,
    },

    inStock: {
      type: Boolean,
      default: true,
    },

    stockAlertEnabled: {
      type: Boolean,
      default: true,
    },

    lastScrapedAt: {
      type: Date,
      default: Date.now,
    },

    sizes: {
      type: [variantOptionSchema],
      default: [],
    },

    patterns: {
      type: [variantOptionSchema],
      default: [],
    },
  },
  { timestamps: true },
);

productSchema.index({ userId: 1, createdAt: -1 });
productSchema.index({ userId: 1, site: 1 });
productSchema.index({ lastScrapedAt: 1 });
productSchema.index({ normalizedUrl: 1 });

const Product = mongoose.model("Product", productSchema);

export default Product;
