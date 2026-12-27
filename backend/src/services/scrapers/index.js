import { scrapeFlipkart, searchFlipkart } from "./flipkart.scraper.js";
import { scrapeAmazon, searchAmazon, getLaunchOptions } from "./amazon.scraper.js";
import { searchMyntra } from "./myntra.scraper.js";
import { scrapeGeneric } from "./generic.scraper.js";
import { getCache, setCache } from "../cache/redis.service.js";

const SCRAPE_TTL_SECONDS = 10 * 60; // 10 minutes
const COMPARE_TTL_SECONDS = 20 * 60; // 20 minutes

export { getLaunchOptions };

export const normalizeProductUrl = (url) => {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "").toLowerCase();
    // Canonical Amazon /dp/ASIN
    if (host.includes("amazon")) {
      const asinMatch = u.pathname.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i);
      if (asinMatch) return `${host}/dp/${asinMatch[1].toUpperCase()}`;
    }
    // Canonical Flipkart /p/item + pid
    if (host.includes("flipkart")) {
      const pid = u.searchParams.get("pid");
      return pid ? `${host}${u.pathname}?pid=${pid}` : `${host}${u.pathname}`;
    }
    return `${host}${u.pathname}`;
  } catch {
    return (url || "").split("?")[0].toLowerCase();
  }
};

const normalizeScrapeKey = (url) => `scrape:${normalizeProductUrl(url)}`;

export const cleanSearchQuery = (title) => {
  if (!title) return "";

  let clean = title.replace(/\.\.\.\s*more/gi, "");
  clean = clean.replace(/\([^)]*\)/g, " ");
  clean = clean.replace(/\[[^\]]*\]/g, " ");
  clean = clean.replace(/\b(combo|pack)\s+of\s+\d+\b/gi, " ");

  const parts = clean.split(/\s+[-–|:]\s+/);
  if (parts.length > 0 && parts[0].trim().length >= 8) {
    clean = parts[0].trim();
  }

  clean = clean.replace(/[,;]/g, " ").replace(/\s+/g, " ").trim();

  const words = clean.split(" ");
  if (words.length > 7) {
    clean = words.slice(0, 7).join(" ");
  }

  return clean;
};

export const scrapeProduct = async (url, { bypassCache = false, browser = null } = {}) => {
  const cacheKey = normalizeScrapeKey(url);
  if (!bypassCache) {
    const cached = await getCache(cacheKey);
    if (cached) return { ...cached, url };
  }

  const lower = url.toLowerCase();
  let result;
  if (lower.includes("flipkart")) result = await scrapeFlipkart(url, { browser });
  else if (lower.includes("amazon")) result = await scrapeAmazon(url, { browser });
  else result = await scrapeGeneric(url, { browser });

  if (result?.currentPrice) {
    await setCache(cacheKey, result, SCRAPE_TTL_SECONDS);
  }
  return result;
};

export const searchProduct = async (query, targetSite) => {
  const clean = cleanSearchQuery(query);
  if (targetSite === "all") return searchAllSites(clean);

  const cacheKey = `compare:${targetSite}:${clean.toLowerCase()}`;
  const cached = await getCache(cacheKey);
  if (cached) return cached;

  let result;
  if (targetSite === "flipkart") result = await searchFlipkart(clean);
  else if (targetSite === "amazon") result = await searchAmazon(clean);
  else if (targetSite === "myntra") result = await searchMyntra(clean);
  else throw new Error("Unsupported target site");

  if (result) {
    await setCache(cacheKey, result, COMPARE_TTL_SECONDS);
  }
  return result;
};

export const searchAllSites = async (query) => {
  const clean = cleanSearchQuery(query);
  const cacheKey = `compare:all:${clean.toLowerCase()}`;
  const cached = await getCache(cacheKey);
  if (cached) return cached;

  const results = [];

  // Run searches sequentially to stay within Render's 512MB RAM limit
  // Running 3 browsers in parallel exhausts memory and causes 502 Bad Gateway (OOM) crashes
  try {
    const amazon = await searchAmazon(clean);
    if (amazon) results.push(amazon);
  } catch (err) {
    console.warn("[searchAllSites] Amazon search failed:", err.message);
  }

  try {
    const flipkart = await searchFlipkart(clean);
    if (flipkart) results.push(flipkart);
  } catch (err) {
    console.warn("[searchAllSites] Flipkart search failed:", err.message);
  }

  try {
    const myntra = await searchMyntra(clean);
    if (myntra) results.push(myntra);
  } catch (err) {
    console.warn("[searchAllSites] Myntra search failed:", err.message);
  }

  if (results.length > 0) {
    await setCache(cacheKey, results, COMPARE_TTL_SECONDS);
  }

  return results;
};

