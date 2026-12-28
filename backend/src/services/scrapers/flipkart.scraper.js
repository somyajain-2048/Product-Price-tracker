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

const getLaunchOptions = () => {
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

export const scrapeFlipkart = async (url, { browser: externalBrowser = null } = {}) => {
  let browser = externalBrowser;
  let page;
  try {
    if (!browser) browser = await puppeteer.launch(getLaunchOptions());
    page = await browser.newPage();

    if (process.env.PROXY_USERNAME && process.env.PROXY_PASSWORD) {
      await page.authenticate({
        username: process.env.PROXY_USERNAME,
        password: process.env.PROXY_PASSWORD,
      });
    }

    await page.evaluateOnNewDocument(() => {
      Object.defineProperty(navigator, "webdriver", { get: () => false });
      window.chrome = { runtime: {} };
    });

    await page.setUserAgent(USER_AGENT);
    await page.setViewport({ width: 1366, height: 768 });
    await page.setExtraHTTPHeaders({
      "Accept-Language": "en-IN,en-US;q=0.9,en;q=0.8",
    });

    let response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
    let status = response?.status();
    if (status === 429) {
      // Back off briefly and retry once after a homepage warmup
      await new Promise((r) => setTimeout(r, 2500));
      try {
        await page.goto("https://www.flipkart.com", { waitUntil: "domcontentloaded", timeout: 20000 });
        await new Promise((r) => setTimeout(r, 1500));
      } catch (_) {}
      response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
      status = response?.status();
    }
    if (status && (status === 429 || status === 503 || status === 403)) {
      throw new Error(`Flipkart blocked or rate-limited the request (HTTP ${status})`);
    }
    await new Promise((r) => setTimeout(r, 2000));

    try {
      await page.click("button._2KpZ6l", { timeout: 3000 });
    } catch (_) {}

    try {
      await page.waitForSelector("span.VU-ZEz, span.B_NuCI, h1, div.Nx9bqj", { timeout: 10000 });
    } catch (_) {}

    const product = await page.evaluate(() => {
      const title =
        document.querySelector("span.VU-ZEz")?.innerText?.trim() ||
        document.querySelector("span.B_NuCI")?.innerText?.trim() ||
        document.querySelector("h1.yhB1nd")?.innerText?.trim() ||
        document.querySelector("h1")?.innerText?.trim() ||
        document.querySelector('meta[property="og:title"]')?.content?.trim();

      const priceRaw =
        document.querySelector("div.Nx9bqj.CxhGGd")?.innerText?.trim() ||
        document.querySelector("div.Nx9bqj")?.innerText?.trim() ||
        document.querySelector("div._30jeq3._16Jk6d")?.innerText?.trim() ||
        document.querySelector("div._30jeq3")?.innerText?.trim() ||
        document.querySelector("div._16Jk6d")?.innerText?.trim() ||
        (() => {
          // Flipkart's newer React-Native-Web pages use obfuscated classes;
          // the main selling price is the largest non-strikethrough ₹ amount near the top.
          const candidates = Array.from(document.querySelectorAll("div, span"))
            .filter((n) => {
              if (n.children.length !== 0) return false;
              const text = (n.textContent || "").trim();
              return /^₹\s*[\d,]+$/.test(text);
            })
            .map((n) => {
              const cs = getComputedStyle(n);
              const rect = n.getBoundingClientRect();
              return {
                text: n.textContent.trim(),
                fontSize: parseFloat(cs.fontSize) || 0,
                lineThrough: cs.textDecorationLine.includes("line-through"),
                top: rect.top,
              };
            })
            .filter((c) => !c.lineThrough && c.top > 0)
            .sort((a, b) => b.fontSize - a.fontSize || a.top - b.top);
          return candidates[0]?.text || null;
        })() ||
        (() => {
          for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
            try {
              const parsed = JSON.parse(script.textContent);
              const items = Array.isArray(parsed) ? parsed : [parsed];
              for (const item of items) {
                const p = item?.offers?.price ?? item?.offers?.[0]?.price;
                if (p) return String(p);
              }
            } catch (_) {}
          }
          return null;
        })();

      const image =
        document.querySelector("img.Xz2QEH")?.src ||
        document.querySelector("img._53J4C-")?.src ||
        document.querySelector("img.DByuf4")?.src ||
        document.querySelector("img._2r_T1I")?.src ||
        Array.from(document.querySelectorAll("img")).find((img) =>
          img.src?.includes("rukminim")
        )?.src ||
        document.querySelector('meta[property="og:image"]')?.content ||
        null;

      const extractFlipkartVariants = (headingKeywords) => {
        const blocks = Array.from(document.querySelectorAll("div, span")).filter((el) => {
          if (el.children.length !== 0) return false;
          const t = (el.textContent || "").trim().toLowerCase();
          return headingKeywords.some((k) => t === k || t === `${k}:`);
        });

        for (const labelEl of blocks) {
          const row = labelEl.parentElement?.parentElement || labelEl.parentElement;
          if (!row) continue;
          const items = Array.from(row.querySelectorAll("li a, li button, a[id^='swatch-']"))
            .map((node) => {
              const text = (node.textContent || node.getAttribute("title") || "").replace(/\s+/g, " ").trim();
              if (!text || text.length > 40) return null;
              const cls = `${node.className || ""} ${node.parentElement?.className || ""}`;
              const disabled =
                node.getAttribute("aria-disabled") === "true" ||
                /unavailable|disabled|out-of-stock/i.test(cls);
              const selected =
                node.getAttribute("aria-selected") === "true" ||
                /selected|active/i.test(cls);
              return { label: text, selected, available: !disabled };
            })
            .filter(Boolean);
          if (items.length > 0) return items.slice(0, 12);
        }
        return [];
      };

      const bodyLower = (document.body?.innerText || "").toLowerCase();
      const hasSoldOutBanner =
        /\b(sold out|currently unavailable|out of stock|coming soon)\b/.test(bodyLower.slice(0, 1800)) &&
        !Array.from(document.querySelectorAll("button")).some((b) =>
          /add to cart|buy now/i.test(b.textContent || "")
        );
      const inStock = !hasSoldOutBanner;

      const sizes = extractFlipkartVariants(["size", "storage", "ram", "capacity"]);
      const patterns = extractFlipkartVariants(["pattern", "color", "colour", "style"]);

      return { title, priceRaw, image, inStock, sizes, patterns };
    });

    if (!product.title) {
      throw new Error("Could not extract title from Flipkart page");
    }

    const priceMatch = product.priceRaw ? product.priceRaw.match(/[\d,]+/) : null;
    const cleanedPrice = priceMatch
      ? Number(priceMatch[0].replace(/,/g, ""))
      : 0;

    if ((!cleanedPrice || isNaN(cleanedPrice)) && product.inStock) {
      throw new Error("Could not extract price from Flipkart page");
    }

    return {
      title: product.title,
      currentPrice: cleanedPrice || 0,
      image: product.image,
      inStock: product.inStock,
      sizes: product.sizes || [],
      patterns: product.patterns || [],
      site: "flipkart",
      url,
    };
  } catch (error) {
    console.error("FLIPKART SCRAPER ERROR:", error.message);
    if (/timeout/i.test(error.message)) {
      throw new Error("Timed out while loading Flipkart product page");
    }
    throw new Error(error.message.startsWith("Flipkart") ? error.message : `Flipkart scraping failed: ${error.message}`);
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

export const searchFlipkart = async (query) => {
  let browser;
  try {
    browser = await puppeteer.launch(getLaunchOptions());
    const page = await browser.newPage();
    await page.evaluateOnNewDocument(() => {
      Object.defineProperty(navigator, "webdriver", { get: () => false });
      window.chrome = { runtime: {} };
    });
    await page.setUserAgent(USER_AGENT);
    await page.setViewport({ width: 1366, height: 768 });

    const url = `https://www.flipkart.com/search?q=${encodeURIComponent(query)}`;
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 25000 });
    await new Promise((r) => setTimeout(r, 1500));

    try {
      await page.click("button._2KpZ6l", { timeout: 3000 });
    } catch (_) {}

    const candidates = await page.evaluate(() => {
      const links = Array.from(document.querySelectorAll("a[href*='/p/']"));
      const seenUrls = new Set();
      const items = [];

      for (const link of links) {
        if (items.length >= 10) break;
        const cleanHref = link.href?.split("?")[0];
        if (!cleanHref || seenUrls.has(cleanHref)) continue;

        let container = link;
        while (container.parentElement && container.parentElement.tagName !== "BODY") {
          if (container.parentElement.querySelectorAll("a[href*='/p/']").length > 1) break;
          container = container.parentElement;
        }

        const allText = container.innerText || "";

        // Extract price from a dedicated price element so adjacent discount/MRP digits
        // (e.g. "₹1,099" + "72% off" -> "109972") are never concatenated.
        let priceText =
          container.querySelector(".Nx9bqj, ._30jeq3")?.textContent?.trim() ||
          (() => {
            const leaf = Array.from(container.querySelectorAll("div, span")).find((el) => {
              if (el.children.length !== 0) return false;
              const t = (el.textContent || "").trim();
              if (!/^₹\s*[\d,]+$/.test(t)) return false;
              return !getComputedStyle(el).textDecorationLine.includes("line-through");
            });
            return leaf?.textContent?.trim() || null;
          })();

        if (!priceText) {
          const fallbackMatch = allText.match(/₹\s*([\d,]+)/);
          priceText = fallbackMatch ? fallbackMatch[1] : null;
        }
        const priceMatch = priceText ? priceText.match(/([\d,]+)/) : null;
        if (!priceMatch) continue;

        let title = container.querySelector("img[alt]")?.alt || link.title;
        if (!title) {
          const lines = allText.split("\n").map((l) => l.trim()).filter(Boolean);
          title = lines.find(
            (l) =>
              l.length > 5 &&
              !l.toLowerCase().includes("add to compare") &&
              !l.includes("₹") &&
              !l.toLowerCase().includes("ratings") &&
              !l.toLowerCase().includes("off")
          );
        }

        const image =
          container.querySelector("img")?.src ||
          Array.from(container.querySelectorAll("img")).find((i) => i.src?.includes("rukminim"))?.src ||
          null;

        const cleanedPrice = Number(priceMatch[1].replace(/,/g, ""));

        if (title && cleanedPrice) {
          seenUrls.add(cleanHref);
          const isSponsored = /\bSponsored\b/i.test(allText);
          items.push({
            title,
            currentPrice: cleanedPrice,
            image,
            site: "flipkart",
            url: link.href,
            isSponsored,
          });
        }
      }

      return items;
    });

    const result = pickBestMatch(candidates, query);

    if (!result) {
      console.warn(`Flipkart search found no matching items for: "${query}"`);
      return null;
    }

    return result;
  } catch (error) {
    console.error("SEARCH FLIPKART ERROR:", error.message);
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

