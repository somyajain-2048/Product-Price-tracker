// import Product from "./product.model.js";
// import { scrapeProduct, normalizeProductUrl } from "../../services/scrapers/index.js";

// export const addProductService = async (userId, data) => {
//   const product = await Product.create({
//     userId,
//     ...data,
//     lowestPrice: data.currentPrice,

//     priceHistory: [
//       {
//         price: data.currentPrice,
//       },
//     ],
//   });

//   return product;
// };

// export const getProductsService = async (userId) => {
//   return await Product.find({ userId });
// };

// export const deleteProductService = async (productId, userId) => {
//   const product = await Product.findOneAndDelete({
//     _id: productId,
//     userId,
//   });

//   if (!product) {
//     throw new Error("Product not found");
//   }

//   return product;
// };

import Product from "./product.model.js";
import { scrapeProduct, normalizeProductUrl } from "../../services/scrapers/index.js";
import { processProductAlerts } from "../../services/notifications/alert.service.js";
import { getIO } from "../../socket.js";
import {
  getCache,
  setCache,
  acquireLock,
  releaseLock,
  invalidateUserProductCache,
} from "../../services/cache/redis.service.js";

const API_CACHE_TTL_SECONDS = 120;

const AUTO_REFRESH_STALE_MS = 15 * 60 * 1000; // 15 minutes TTL
const activeRefreshes = new Set();

// ==========================
// ADD PRODUCT
// ==========================

export const addProductService = async (userId, input) => {
  const url = typeof input === "string" ? input : input.url;
  const clientData = typeof input === "object" && input !== null ? input : null;
  const normalizedUrl = normalizeProductUrl(url);
  const freshCutoff = new Date(Date.now() - AUTO_REFRESH_STALE_MS);

  let scrapedData;

  if (clientData?.title && clientData?.currentPrice > 0) {
    const lowerUrl = url.toLowerCase();
    const inferredSite = lowerUrl.includes("flipkart")
      ? "flipkart"
      : lowerUrl.includes("amazon")
      ? "amazon"
      : lowerUrl.includes("myntra")
      ? "myntra"
      : "store";
    scrapedData = {
      title: clientData.title,
      currentPrice: Math.round(clientData.currentPrice),
      image: clientData.image || "",
      site: clientData.site || inferredSite,
      url,
      inStock: clientData.inStock !== false,
      sizes: [],
      patterns: [],
    };
  } else {
    // Deduplicate across users: reuse recent scrape data if another user already tracks this URL
    const existingFresh = await Product.findOne({
      normalizedUrl,
      lastScrapedAt: { $gte: freshCutoff },
    }).lean();

    scrapedData = existingFresh
      ? {
          title: existingFresh.title,
          currentPrice: existingFresh.currentPrice,
          image: existingFresh.image,
          site: existingFresh.site,
          url,
          inStock: existingFresh.inStock !== false,
          sizes: existingFresh.sizes || [],
          patterns: existingFresh.patterns || [],
        }
      : await scrapeProduct(url);
  }

  // Save to DB
  const product = await Product.create({
    userId,

    title: scrapedData.title,

    currentPrice: scrapedData.currentPrice,

    image: scrapedData.image,

    site: scrapedData.site,

    url: scrapedData.url || url,

    normalizedUrl,

    lowestPrice: scrapedData.currentPrice,

    inStock: scrapedData.inStock !== false,

    sizes: scrapedData.sizes || [],

    patterns: scrapedData.patterns || [],

    lastScrapedAt: new Date(),

    priceHistory: [
      {
        price: scrapedData.currentPrice,
      },
    ],
  });

  await invalidateUserProductCache(userId, product._id);

  return product;
};

// ==========================
// GET PRODUCTS
// ==========================

export const getProductsService = async (userId) => {
  const cacheKey = `products:user:${userId.toString()}`;
  const cached = await getCache(cacheKey);
  if (cached) return cached;

  const products = await Product.find({ userId });
  await setCache(cacheKey, products, API_CACHE_TTL_SECONDS);
  return products;
};

// ==========================
// DELETE PRODUCT
// ==========================

export const deleteProductService = async (productId, userId) => {
  const product = await Product.findOneAndDelete({
    _id: productId,
    userId,
  });

  if (!product) {
    throw new Error("Product not found");
  }

  await invalidateUserProductCache(userId, productId);
  return product;
};

// ==========================
// GET SINGLE PRODUCT
// ==========================

export const getProductByIdService = async (productId, userId) => {
  const cacheKey = `product:${productId.toString()}:${userId.toString()}`;
  let product = await getCache(cacheKey);

  if (!product) {
    const doc = await Product.findOne({ _id: productId, userId });
    if (!doc) throw new Error("Product not found");
    product = doc;
    await setCache(cacheKey, product, API_CACHE_TTL_SECONDS);
  }

  // On-Demand Stale-While-Revalidate:
  // If the product was last scraped more than AUTO_REFRESH_STALE_MS ago,
  // trigger a background scrape and broadcast via Socket.IO when ready.
  const lastCheck = product.lastScrapedAt || product.updatedAt;
  const isStale = !lastCheck || Date.now() - new Date(lastCheck).getTime() > AUTO_REFRESH_STALE_MS;
  const key = productId.toString();

  if (isStale && !activeRefreshes.has(key)) {
    const lockKey = `lock:refresh:${key}`;
    const locked = await acquireLock(lockKey, 120);
    if (locked) {
      activeRefreshes.add(key);
      (async () => {
        try {
          console.log(`[AutoRefresh] Product "${product.title?.slice(0, 30)}" is stale. Auto-refreshing in background...`);
          await refreshProductPriceService(productId, userId);
          console.log(`[AutoRefresh] Background refresh finished for "${product.title?.slice(0, 30)}".`);
        } catch (err) {
          console.warn(`[AutoRefresh] Background auto-refresh failed for ${productId}:`, err.message);
        } finally {
          activeRefreshes.delete(key);
          await releaseLock(lockKey);
        }
      })();
    }
  }

  return product;
};

// ==========================
// REFRESH PRODUCT PRICE
// ==========================

export const refreshProductPriceService = async (productId, userId) => {
  const product = await Product.findOne({ _id: productId, userId });
  if (!product) throw new Error("Product not found");

  const oldPrice = product.currentPrice;
  const wasInStock = product.inStock !== false;
  const scrapedData = await scrapeProduct(product.url, { bypassCache: true });
  const nowInStock = scrapedData?.inStock !== false;

  if (!scrapedData || ((!scrapedData.currentPrice || isNaN(scrapedData.currentPrice)) && nowInStock)) {
    throw new Error("Could not extract a valid price during refresh");
  }

  const newPrice = scrapedData.currentPrice > 0 ? scrapedData.currentPrice : oldPrice;

  product.currentPrice = newPrice;
  product.inStock = nowInStock;
  product.lastScrapedAt = new Date();

  if (newPrice > 0 && (!product.lowestPrice || newPrice < product.lowestPrice)) {
    product.lowestPrice = newPrice;
  }

  if (scrapedData.image && (!product.image || product.image.includes("placeholder"))) {
    product.image = scrapedData.image;
  }
  if (scrapedData.title && (!product.title || product.title === "Amazon Product" || product.title === "Flipkart Product")) {
    product.title = scrapedData.title;
  }
  if (Array.isArray(scrapedData.sizes) && scrapedData.sizes.length > 0) {
    product.sizes = scrapedData.sizes;
  }
  if (Array.isArray(scrapedData.patterns) && scrapedData.patterns.length > 0) {
    product.patterns = scrapedData.patterns;
  }

  // Only add a new history entry if the price actually changed
  const lastHistoryEntry = product.priceHistory[product.priceHistory.length - 1];
  if (newPrice > 0 && (!lastHistoryEntry || lastHistoryEntry.price !== newPrice)) {
    product.priceHistory.push({ price: newPrice, date: new Date() });
  }

  const io = getIO();
  await processProductAlerts({ product, oldPrice, newPrice, wasInStock, nowInStock, io });

  await product.save();
  await invalidateUserProductCache(userId, productId);

  if (io && userId) {
    io.to(`user_${userId.toString()}`).emit("price_updated", {
      productId: product._id,
      currentPrice: newPrice,
      lowestPrice: product.lowestPrice,
      inStock: product.inStock,
      priceHistory: product.priceHistory,
      lastScrapedAt: product.lastScrapedAt,
    });
  }

  return product;
};

// ==========================
// TOGGLE FAVORITE
// ==========================

export const toggleFavoriteService = async (productId, userId) => {
  const product = await Product.findOne({ _id: productId, userId });

  if (!product) {
    throw new Error("Product not found");
  }

  product.isFavorite = !product.isFavorite;
  await product.save();
  await invalidateUserProductCache(userId, productId);

  return product;
};

export const setTargetPriceService = async (productId, userId, targetPrice) => {
  const product = await Product.findOne({ _id: productId, userId });
  if (!product) {
    throw new Error("Product not found");
  }

  const parsed = targetPrice === null || targetPrice === "" ? null : Number(targetPrice);
  if (parsed !== null && (isNaN(parsed) || parsed <= 0)) {
    throw new Error("Target price must be a positive number");
  }

  product.targetPrice = parsed;
  product.targetAlertSentAt = null;
  await product.save();
  await invalidateUserProductCache(userId, productId);
  return product;
};

export const toggleStockAlertService = async (productId, userId) => {
  const product = await Product.findOne({ _id: productId, userId });
  if (!product) {
    throw new Error("Product not found");
  }

  product.stockAlertEnabled = !(product.stockAlertEnabled !== false);
  await product.save();
  await invalidateUserProductCache(userId, productId);
  return product;
};

// ==========================
// SEARCH PRODUCTS PAGINATED
// ==========================

export const searchProductsService = async (userId, search, site, sortBy, page, limit) => {
  const cacheKey = `products:search:${userId.toString()}:${search || ""}:${site || "all"}:${sortBy || "recent"}:${page}:${limit}`;
  const cached = await getCache(cacheKey);
  if (cached) return cached;

  const query = { userId };
  
  if (search) {
    query.title = { $regex: search, $options: 'i' };
  }
  
  if (site && site !== 'all') {
    query.site = site;
  }
  
  let sortOption = {};
  if (sortBy === 'price-asc') sortOption = { currentPrice: 1 };
  else if (sortBy === 'price-desc') sortOption = { currentPrice: -1 };
  else sortOption = { createdAt: -1 }; // default to recent
  
  const skip = (page - 1) * limit;
  
  const products = await Product.find(query)
    .sort(sortOption)
    .skip(skip)
    .limit(limit);
    
  const totalProducts = await Product.countDocuments(query);
  const totalPages = Math.ceil(totalProducts / limit);
  
  const result = {
    products,
    pagination: {
      totalProducts,
      totalPages,
      currentPage: page,
      limit
    }
  };

  await setCache(cacheKey, result, API_CACHE_TTL_SECONDS);
  return result;
};