import puppeteer from "puppeteer";
import { pickBestMatch } from "./matchHelper.js";

const PUPPETEER_ARGS = [
  "--no-sandbox",
  "--disable-setuid-sandbox",
  "--disable-dev-shm-usage",
  "--disable-gpu",
  "--no-zygote",
  "--disable-blink-features=AutomationControlled",
  "--disable-infobars",
  "--window-size=1366,768",
];

export const getLaunchOptions = () => {
  const args = [...PUPPETEER_ARGS];
  if (process.env.PROXY_URL) {
    args.push(`--proxy-server=${process.env.PROXY_URL}`);
  }
  return {
    headless: true,
    args,
    ...(process.env.PUPPETEER_EXECUTABLE_PATH ? { executablePath: process.env.PUPPETEER_EXECUTABLE_PATH } : {}),
  };
};

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const STEALTH_SCRIPT = () => {
  Object.defineProperty(navigator, "webdriver", { get: () => false });
  window.chrome = { runtime: {} };
};

const configurePage = async (page) => {
  if (process.env.PROXY_USERNAME && process.env.PROXY_PASSWORD) {
    await page.authenticate({
      username: process.env.PROXY_USERNAME,
      password: process.env.PROXY_PASSWORD,
    });
  }
  await page.evaluateOnNewDocument(STEALTH_SCRIPT);
  await page.setUserAgent(USER_AGENT);
  await page.setViewport({ width: 1366, height: 768 });
  await page.setExtraHTTPHeaders({
    "Accept-Language": "en-IN,en-US;q=0.9,en;q=0.8",
  });
};

export const parseAmazonPrice = (raw) => {
  if (!raw) return 0;
  const cleaned = raw.replace(/[₹$,\s]/g, "");
  const match = cleaned.match(/\d+(?:\.\d+)?/);
  if (!match) return 0;
  return Math.round(parseFloat(match[0]));
};

export const scrapeAmazon = async (url, { browser: externalBrowser = null } = {}) => {
  let browser = externalBrowser;
  let page;
  try {
    if (!browser) browser = await puppeteer.launch(getLaunchOptions());
    page = await browser.newPage();
    await configurePage(page);

    const response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
    const status = response?.status();
    if (status && (status === 429 || status === 503)) {
      throw new Error(`Amazon rate-limited the request (HTTP ${status})`);
    }
    await new Promise((r) => setTimeout(r, 1500));

    const isBlocked = await page.evaluate(
      () => !!document.querySelector("form[action*='validateCaptcha'], #captchacharacters")
    );
    if (isBlocked) {
      throw new Error("Amazon temporarily blocked automated access (CAPTCHA)");
    }

    try {
      await page.waitForSelector("#productTitle, h1#title, #corePriceDisplay_desktop_feature_div", { timeout: 10000 });
    } catch (_) {}

    // Amazon occasionally serves a stripped shell on cold first visit; reload once if title is still missing
    const hasTitle = await page.evaluate(() => !!(document.querySelector("#productTitle") || document.querySelector("h1#title")));
    if (!hasTitle) {
      await page.reload({ waitUntil: "domcontentloaded", timeout: 60000 });
      await new Promise((r) => setTimeout(r, 1500));
      try {
        await page.waitForSelector("#productTitle, h1#title, #corePriceDisplay_desktop_feature_div", { timeout: 10000 });
      } catch (_) {}
    }

    const product = await page.evaluate(() => {
      const getText = (sel) => {
        const el = document.querySelector(sel);
        return (el?.textContent || el?.innerText || "").trim();
      };

      const title =
        getText("#productTitle") ||
        getText("#title") ||
        getText("h1") ||
        document.querySelector('meta[property="og:title"]')?.content?.trim();

      const priceSelectors = [
        "#corePriceDisplay_desktop_feature_div .priceToPay .a-offscreen",
        "#corePriceDisplay_desktop_feature_div .priceToPay .a-price-whole",
        "#corePriceDisplay_desktop_feature_div .a-price .a-offscreen",
        "#corePriceDisplay_desktop_feature_div .a-price-whole",
        "#corePrice_feature_div .a-price .a-offscreen",
        "#corePrice_feature_div .a-price-whole",
        "#apex_desktop .priceToPay .a-offscreen",
        "#apex_desktop .priceToPay .a-price-whole",
        "#tp_price_block_total_price_ww .a-offscreen",
        "#priceblock_ourprice",
        "#priceblock_dealprice",
        "#priceblock_saleprice",
        "#newBuyBoxPrice",
        "#sns-base-price",
        "#price",
        ".priceToPay .a-price-whole",
        ".a-price .a-offscreen",
        ".a-price-whole",
        'span.a-price span[aria-hidden="true"]',
        ".a-color-price",
      ];

      let priceRaw = "";
      for (const sel of priceSelectors) {
        const val = getText(sel);
        if (val && /\d/.test(val)) {
          priceRaw = val;
          break;
        }
      }

      const image =
        document.querySelector("#landingImage")?.src ||
        document.querySelector("#imgBlkFront")?.src ||
        document.querySelector("#main-image")?.src ||
        document.querySelector("img.a-dynamic-image")?.src ||
        document.querySelector('meta[property="og:image"]')?.content ||
        null;

      const extractAmazonVariants = (containerSelectors) => {
        for (const sel of containerSelectors) {
          const root = document.querySelector(sel);
          if (!root) continue;

          // Swatch list (li items inside twister)
          const listItems = Array.from(root.querySelectorAll("li"));
          if (listItems.length > 0) {
            const items = listItems
              .map((li) => {
                const cls = li.className || "";
                const rawLabel =
                  li.querySelector(".swatch-title-text-display, .twisterTextDiv, .a-button-text, img")?.textContent?.trim() ||
                  li.querySelector("img")?.getAttribute("alt")?.trim() ||
                  li.getAttribute("title")?.replace(/^Click to select\s+/i, "").trim() ||
                  "";
                const label = rawLabel.replace(/\s+/g, " ").trim();
                if (!label) return null;
                return {
                  label,
                  selected: cls.includes("swatchSelect") || li.getAttribute("aria-checked") === "true",
                  available: !cls.includes("swatchUnavailable") && li.getAttribute("aria-disabled") !== "true",
                };
              })
              .filter(Boolean);
            if (items.length > 0) return items.slice(0, 12);
          }

          // Native dropdown (e.g. clothing/shoes size)
          const options = Array.from(root.querySelectorAll("select option"))
            .map((opt) => {
              const label = (opt.textContent || "").trim();
              if (!label || /^select$/i.test(label)) return null;
              return {
                label,
                selected: opt.selected,
                available: !opt.disabled && !/unavailable/i.test(opt.className || ""),
              };
            })
            .filter(Boolean);
          if (options.length > 0) return options.slice(0, 12);
        }
        return [];
      };

      const availText = (
        getText("#availability") ||
        getText("#outOfStock") ||
        ""
      ).toLowerCase();
      const hasBuyBtn = !!(
        document.querySelector("#add-to-cart-button") ||
        document.querySelector("#buy-now-button")
      );
      const inStock =
        !/currently unavailable|out of stock|temporarily out of stock|we don't know when/i.test(availText) &&
        (hasBuyBtn || !availText);

      const sizes = extractAmazonVariants(["#variation_size_name", "#native_dropdown_selected_size_name"]);
      const patterns = extractAmazonVariants([
        "#variation_pattern_name",
        "#variation_style_name",
        "#variation_color_name",
      ]);

      return { title, priceRaw, image, inStock, sizes, patterns };
    });

    if (!product.title) {
      throw new Error("Could not extract product title from Amazon page");
    }

    const cleanedPrice = parseAmazonPrice(product.priceRaw);
    if ((!cleanedPrice || isNaN(cleanedPrice)) && product.inStock) {
      throw new Error("Could not extract product price from Amazon page");
    }

    return {
      title: product.title,
      currentPrice: cleanedPrice || 0,
      image: product.image,
      inStock: product.inStock,
      sizes: product.sizes || [],
      patterns: product.patterns || [],
      site: "amazon",
      url,
    };
  } catch (error) {
    console.error("AMAZON SCRAPER ERROR:", error.message);
    if (/timeout/i.test(error.message)) {
      throw new Error("Timed out while loading Amazon product page");
    }
    throw new Error(error.message.startsWith("Amazon") ? error.message : `Amazon scraping failed: ${error.message}`);
  } finally {
    try {
      await page?.close();
    } catch (_) {}
    if (!externalBrowser) {
      try {
        await browser?.close();
      } catch (_) {}
    }
  }
};

export const searchAmazon = async (query) => {
  let browser;
  try {
    browser = await puppeteer.launch(getLaunchOptions());
    const page = await browser.newPage();
    await configurePage(page);

    const url = `https://www.amazon.in/s?k=${encodeURIComponent(query)}`;
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 25000 });
    try {
      await page.waitForSelector('div[data-component-type="s-search-result"]', { timeout: 8000 });
    } catch (_) {}

    const candidates = await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('div[data-component-type="s-search-result"]'));
      const items = [];

      for (const card of cards) {
        if (items.length >= 10) break;
        const priceSelectors = [".a-price .a-offscreen", ".a-price-whole", ".a-price span"];
        let priceNum = 0;
        for (const sel of priceSelectors) {
          const el = card.querySelector(sel);
          const priceText = (el?.textContent || el?.innerText || "").trim();
          if (!priceText) continue;
          const cleanedStr = priceText.replace(/[₹$,\s]/g, "");
          const match = cleanedStr.match(/\d+(?:\.\d+)?/);
          if (match) {
            const parsed = Math.round(parseFloat(match[0]));
            if (parsed > 0 && !isNaN(parsed)) {
              priceNum = parsed;
              break;
            }
          }
        }
        if (!priceNum) continue;

        const titleLink =
          card.querySelector("a.a-link-normal.s-line-clamp-3") ||
          card.querySelector("a.a-link-normal.s-line-clamp-2") ||
          card.querySelector("a.a-link-normal.s-line-clamp-4") ||
          card.querySelector("a.a-text-normal") ||
          card.querySelector("h2 a");

        let title = (titleLink?.innerText || titleLink?.textContent || "").trim();
        if (!title || title.length < 3) {
          const headings = Array.from(card.querySelectorAll("h2"))
            .map((h) => (h.innerText || h.textContent || "").trim())
            .filter(Boolean);
          title = headings.find((h) => h.length > 5) || headings[0] || "Amazon Product";
        }

        const href =
          titleLink?.href ||
          card.querySelector("a[href*='/dp/']")?.href ||
          card.querySelector("a.a-link-normal[href*='/dp/']")?.href ||
          card.querySelector("a[href*='/gp/product/']")?.href ||
          null;

        const image = card.querySelector("img.s-image")?.src || null;

        if (title && priceNum && href) {
          const isSponsored = href.includes("/sspa/click") || /\bSponsored\b/i.test(card.innerText || "");
          items.push({
            title,
            currentPrice: priceNum,
            image,
            site: "amazon",
            url: href,
            isSponsored,
          });
        }
      }
      return items;
    });

    const result = pickBestMatch(candidates, query);

    if (!result) {
      console.warn(`Amazon search found no matching items for: "${query}"`);
      return null;
    }

    return result;
  } catch (error) {
    console.error("SEARCH AMAZON ERROR:", error.message);
    return null;
  } finally {
    try {
      await page?.close();
    } catch (_) {}
    if (!externalBrowser) {
      try {
        await browser?.close();
      } catch (_) {}
    }
  }
};

