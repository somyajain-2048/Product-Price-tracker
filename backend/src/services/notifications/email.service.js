import nodemailer from "nodemailer";
import {
  buildPriceDropEmail,
  buildTargetPriceEmail,
  buildStockAlertEmail,
} from "./email.template.js";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const sendMailSafe = async ({ to, subject, html, label }) => {
  if (!to || !process.env.EMAIL_USER || !process.env.EMAIL_PASS) return;
  try {
    await transporter.sendMail({
      from: `"PriceTrack" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    });
    console.log(`[Email:${label}] Sent to ${to}`);
  } catch (err) {
    console.error(`[Email:${label}] Failed:`, err.message);
  }
};

const clipTitle = (title) => (title.length > 60 ? title.substring(0, 60) + "…" : title);

export const sendPriceDropEmail = async ({
  to,
  userName,
  productTitle,
  oldPrice,
  newPrice,
  productUrl,
  productImage,
}) => {
  const savingsPct = Math.round(((oldPrice - newPrice) / oldPrice) * 100);
  const html = buildPriceDropEmail({ userName, productTitle, oldPrice, newPrice, productUrl, productImage });
  await sendMailSafe({
    to,
    subject: `Price dropped ${savingsPct}% — "${clipTitle(productTitle)}"`,
    html,
    label: "PriceDrop",
  });
};

export const sendTargetPriceEmail = async ({
  to,
  userName,
  productTitle,
  targetPrice,
  newPrice,
  productUrl,
  productImage,
}) => {
  const html = buildTargetPriceEmail({ userName, productTitle, targetPrice, newPrice, productUrl, productImage });
  await sendMailSafe({
    to,
    subject: `Target Price Reached (₹${newPrice.toLocaleString("en-IN")}) — "${clipTitle(productTitle)}"`,
    html,
    label: "TargetPrice",
  });
};

export const sendStockAlertEmail = async ({
  to,
  userName,
  productTitle,
  inStock,
  currentPrice,
  productUrl,
  productImage,
}) => {
  const html = buildStockAlertEmail({ userName, productTitle, inStock, currentPrice, productUrl, productImage });
  await sendMailSafe({
    to,
    subject: `${inStock ? "Back in Stock" : "Out of Stock"} — "${clipTitle(productTitle)}"`,
    html,
    label: "StockAlert",
  });
};
