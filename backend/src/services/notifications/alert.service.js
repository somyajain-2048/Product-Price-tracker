import User from "../../modules/auth/auth.model.js";
import {
  sendPriceDropEmail,
  sendTargetPriceEmail,
  sendStockAlertEmail,
} from "./email.service.js";

/**
 * Evaluates target-price, price-drop, and stock-change conditions for a product,
 * dispatches emails + Socket.IO events, and updates targetAlertSentAt on the model.
 */
export const processProductAlerts = async ({
  product,
  oldPrice,
  newPrice,
  wasInStock,
  nowInStock,
  io,
}) => {
  const userIdStr = product.userId?.toString();
  const userRoom = userIdStr ? `user_${userIdStr}` : null;

  const hitTarget =
    typeof product.targetPrice === "number" &&
    product.targetPrice > 0 &&
    newPrice > 0 &&
    newPrice <= product.targetPrice &&
    !product.targetAlertSentAt;

  const priceDropped = newPrice > 0 && oldPrice > 0 && newPrice < oldPrice;
  const stockChanged = typeof wasInStock === "boolean" && typeof nowInStock === "boolean" && wasInStock !== nowInStock;

  // Reset target alert flag if price climbed back above target
  if (product.targetPrice && newPrice > product.targetPrice && product.targetAlertSentAt) {
    product.targetAlertSentAt = null;
  }

  let user = null;
  if ((hitTarget || priceDropped || (stockChanged && product.stockAlertEnabled !== false)) && product.userId) {
    try {
      user = await User.findById(product.userId).lean();
    } catch (err) {
      console.warn("[AlertService] Failed to load user:", err.message);
    }
  }

  // 1. Target price reached
  if (hitTarget) {
    product.targetAlertSentAt = new Date();
    if (user?.email) {
      await sendTargetPriceEmail({
        to: user.email,
        userName: user.name,
        productTitle: product.title,
        targetPrice: product.targetPrice,
        newPrice,
        productUrl: product.url,
        productImage: product.image,
      });
    }
    if (io && userRoom) {
      io.to(userRoom).emit("target_price_reached", {
        productId: product._id,
        productTitle: product.title,
        targetPrice: product.targetPrice,
        newPrice,
      });
    }
  } else if (priceDropped) {
    // 2. General price drop (skipped if target-price email already sent for this check)
    if (user?.email) {
      await sendPriceDropEmail({
        to: user.email,
        userName: user.name,
        productTitle: product.title,
        oldPrice,
        newPrice,
        productUrl: product.url,
        productImage: product.image,
      });
    }
  }

  if (priceDropped && io && userRoom) {
    io.to(userRoom).emit("price_drop", {
      productId: product._id,
      productTitle: product.title,
      oldPrice,
      newPrice,
      productUrl: product.url,
      productImage: product.image,
    });
  }

  // 3. Out-of-stock / Back-in-stock transition
  if (stockChanged) {
    if (product.stockAlertEnabled !== false && user?.email) {
      await sendStockAlertEmail({
        to: user.email,
        userName: user.name,
        productTitle: product.title,
        inStock: nowInStock,
        currentPrice: newPrice || oldPrice,
        productUrl: product.url,
        productImage: product.image,
      });
    }
    if (io && userRoom) {
      io.to(userRoom).emit("stock_changed", {
        productId: product._id,
        productTitle: product.title,
        inStock: nowInStock,
      });
    }
  }
};
