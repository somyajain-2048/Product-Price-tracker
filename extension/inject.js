(function () {
  const extractProductFromDom = () => {
    const host = window.location.hostname.toLowerCase();
    const url = window.location.href;

    const parsePrice = (raw) => {
      if (!raw) return 0;
      const cleaned = raw.replace(/[₹$,\s]/g, "");
      const m = cleaned.match(/\d+(?:\.\d+)?/);
      return m ? Math.round(parseFloat(m[0])) : 0;
    };

    if (host.includes("flipkart")) {
      const title =
        document.querySelector("span.VU-ZEz")?.innerText?.trim() ||
        document.querySelector("span.B_NuCI")?.innerText?.trim() ||
        document.querySelector("h1.yhB1nd")?.innerText?.trim() ||
        document.querySelector("h1")?.innerText?.trim() ||
        document.querySelector('meta[property="og:title"]')?.content?.trim() ||
        "";

      let priceRaw =
        document.querySelector("div.Nx9bqj.CxhGGd")?.innerText?.trim() ||
        document.querySelector("div.Nx9bqj")?.innerText?.trim() ||
        document.querySelector("div._30jeq3")?.innerText?.trim() ||
        document.querySelector("div._16Jk6d")?.innerText?.trim() ||
        "";

      if (!priceRaw) {
        const candidates = Array.from(document.querySelectorAll("div, span"))
          .filter((n) => n.children.length === 0 && /^₹\s*[\d,]+$/.test((n.textContent || "").trim()))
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
        priceRaw = candidates[0]?.text || "";
      }

      const image =
        document.querySelector("img.Xz2QEH")?.src ||
        document.querySelector("img._53J4C-")?.src ||
        document.querySelector("img.DByuf4")?.src ||
        Array.from(document.querySelectorAll("img")).find((i) => i.src?.includes("rukminim"))?.src ||
        document.querySelector('meta[property="og:image"]')?.content ||
        null;

      const currentPrice = parsePrice(priceRaw);
      if (title && currentPrice > 0) {
        return { url, title, currentPrice, image, site: "flipkart" };
      }
      return { url };
    }

    if (host.includes("amazon")) {
      const getText = (sel) => {
        const el = document.querySelector(sel);
        return (el?.textContent || el?.innerText || "").trim();
      };
      const title =
        getText("#productTitle") ||
        getText("#title") ||
        getText("h1") ||
        document.querySelector('meta[property="og:title"]')?.content?.trim() ||
        "";

      const priceSelectors = [
        "#corePriceDisplay_desktop_feature_div .priceToPay .a-offscreen",
        "#corePriceDisplay_desktop_feature_div .priceToPay .a-price-whole",
        "#corePriceDisplay_desktop_feature_div .a-price .a-offscreen",
        "#corePriceDisplay_desktop_feature_div .a-price-whole",
        "#corePrice_feature_div .a-price .a-offscreen",
        "#corePrice_feature_div .a-price-whole",
        "#priceblock_ourprice",
        "#priceblock_dealprice",
        ".priceToPay .a-price-whole",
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
        document.querySelector("img.a-dynamic-image")?.src ||
        document.querySelector('meta[property="og:image"]')?.content ||
        null;

      const currentPrice = parsePrice(priceRaw);
      if (title && currentPrice > 0) {
        return { url, title, currentPrice, image, site: "amazon" };
      }
      return { url };
    }

    return { url };
  };

  // Allow popup.js to request live product extraction from the open tab
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "extractProduct") {
      sendResponse(extractProductFromDom());
    }
  });

  // Prevent multiple button injections
  if (document.getElementById("ppt-floating-btn")) return;

  const btn = document.createElement("button");
  btn.id = "ppt-floating-btn";

  const icon = `<svg fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>`;
  btn.innerHTML = `${icon} Track Price`;

  document.body.appendChild(btn);

  btn.addEventListener("click", () => {
    btn.className = "ppt-saving";
    btn.innerHTML = `Tracking...`;

    const payload = extractProductFromDom();

    chrome.runtime.sendMessage(
      {
        action: "trackProduct",
        ...payload,
      },
      (response) => {
        if (response && response.success) {
          btn.className = "ppt-success";
          btn.innerHTML = `Tracked!`;
          setTimeout(() => {
            btn.style.display = "none";
          }, 3000);
        } else {
          btn.className = "ppt-error";
          btn.innerHTML = `Failed (Check Login)`;
          setTimeout(() => {
            btn.className = "";
            btn.innerHTML = `${icon} Try Again`;
          }, 3000);
        }
      }
    );
  });
})();
