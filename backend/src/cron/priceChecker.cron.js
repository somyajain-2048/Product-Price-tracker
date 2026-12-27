import cron from "node-cron";
import puppeteer from "puppeteer";
import Product from "../modules/product/product.model.js";
import { scrapeProduct, normalizeProductUrl, getLaunchOptions } from "../services/scrapers/index.js";
import { processProductAlerts } from "../services/notifications/alert.service.js";
import { invalidateUserProductCache } from "../services/cache/redis.service.js";

const CRON_STALE_MS = 110 * 60 * 1000; // Skip products checked within the last ~2 hours

const randomJitter = (minMs = 4000, maxMs = 7000) =>
  new Promise((r) => setTimeout(r, minMs + Math.floor(Math.random() * (maxMs - minMs))));

const startPriceChecker = (io) => {
  // Runs every 2 hours
  cron.schedule("0 */2 * * *", async () => {
    console.log(`[${new Date().toISOString()}] Price checker started`);
    let sharedBrowser = null;

    try {
      const staleCutoff = new Date(Date.now() - CRON_STALE_MS);
      const staleProducts = await Product.find({
        $or: [{ lastScrapedAt: { $exists: false } }, { lastScrapedAt: { $lt: staleCutoff } }],
      });

      if (!staleProducts.length) {
        console.log("[PriceCheck] All products were checked recently — skipping.");
        return;
      }

      const urlGroups = new Map();
      for (const product of staleProducts) {
        const key = product.normalizedUrl || normalizeProductUrl(product.url);
        if (!urlGroups.has(key)) urlGroups.set(key, []);
        urlGroups.get(key).push(product);
      }

      console.log(
        `[PriceCheck] Checking ${urlGroups.size} unique URLs across ${staleProducts.length} stale products...`
      );

      sharedBrowser = await puppeteer.launch(getLaunchOptions());
      let index = 0;

      for (const [normKey, group] of urlGroups.entries()) {
        if (index > 0) await randomJitter(4000, 7000);
        index++;

        const representative = group[0];
        try {
          const scrapedData = await scrapeProduct(representative.url, {
            bypassCache: true,
            browser: sharedBrowser,
          });
          const nowInStock = scrapedData.inStock !== false;

          for (const product of group) {
            const oldPrice = product.currentPrice;
            const wasInStock = product.inStock !== false;
            const newPrice = scrapedData.currentPrice > 0 ? scrapedData.currentPrice : oldPrice;

            console.log(`[PriceCheck] "${product.title}" | ₹${oldPrice} → ₹${newPrice} | inStock=${nowInStock}`);

            await processProductAlerts({ product, oldPrice, newPrice, wasInStock, nowInStock, io });

            product.currentPrice = newPrice;
            product.inStock = nowInStock;
            product.lastScrapedAt = new Date();
            if (!product.normalizedUrl) product.normalizedUrl = normKey;

            if (newPrice > 0 && (!product.lowestPrice || newPrice < product.lowestPrice)) {
              product.lowestPrice = newPrice;
            }
            if (Array.isArray(scrapedData.sizes) && scrapedData.sizes.length > 0) {
              product.sizes = scrapedData.sizes;
            }
            if (Array.isArray(scrapedData.patterns) && scrapedData.patterns.length > 0) {
              product.patterns = scrapedData.patterns;
            }

            const lastHistory = product.priceHistory[product.priceHistory.length - 1];
            if (newPrice > 0 && (!lastHistory || lastHistory.price !== newPrice)) {
              product.priceHistory.push({ price: newPrice });
            }

            await product.save();
            await invalidateUserProductCache(product.userId, product._id);

            if (io && product.userId) {
              io.to(`user_${product.userId.toString()}`).emit("price_updated", {
                productId: product._id,
                currentPrice: newPrice,
                lowestPrice: product.lowestPrice,
                inStock: product.inStock,
                priceHistory: product.priceHistory,
                lastScrapedAt: product.lastScrapedAt,
              });
            }
          }
        } catch (err) {
          console.error(`[PriceCheck] Failed for "${representative.title}":`, err.message);
        }
      }

      console.log("[PriceCheck] Done.");
    } catch (err) {
      console.error("[PriceCheck] Fatal cron error:", err.message);
    } finally {
      try {
        await sharedBrowser?.close();
      } catch (_) {}
    }
  });

  console.log("[PriceCheck] Cron scheduled — runs every 2 hours");
};

export default startPriceChecker;
