const wrapEmailLayout = ({ badge, heading, gradient, bodyHtml }) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${heading}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:Arial,sans-serif;-webkit-font-smoothing:antialiased;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f1f5f9;padding:40px 16px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;">
          <tr>
            <td style="background:${gradient};padding:36px 40px;border-radius:16px 16px 0 0;text-align:center;">
              <p style="margin:0 0 6px 0;color:rgba(255,255,255,0.65);font-size:11px;letter-spacing:3px;text-transform:uppercase;">${badge}</p>
              <h1 style="margin:0;color:#ffffff;font-size:28px;font-weight:400;letter-spacing:-0.5px;">${heading}</h1>
            </td>
          </tr>
          <tr>
            <td style="background:#ffffff;padding:36px 40px;border-radius:0 0 16px 16px;">
              ${bodyHtml}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;

const productCardHtml = ({ productTitle, productImage, priceLineHtml }) => `
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:24px;overflow:hidden;">
  <tr>
    ${productImage ? `
    <td width="100" valign="middle" style="padding:20px 0 20px 20px;">
      <img src="${productImage}" alt="Product" width="70" height="70" style="display:block;width:70px;height:70px;object-fit:contain;border-radius:8px;background:#fff;" />
    </td>` : ""}
    <td valign="middle" style="padding:20px;">
      <p style="margin:0 0 12px 0;color:#1e293b;font-size:14px;line-height:1.5;">${productTitle}</p>
      ${priceLineHtml}
    </td>
  </tr>
</table>
`;

const ctaButtonHtml = (url, label) => `
<table width="100%" cellpadding="0" cellspacing="0" border="0">
  <tr>
    <td align="center">
      <a href="${url}" target="_blank" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:14px 28px;border-radius:10px;">
        ${label}
      </a>
    </td>
  </tr>
</table>
`;

export const buildPriceDropEmail = ({ userName, productTitle, oldPrice, newPrice, productUrl, productImage }) => {
  const savings = oldPrice - newPrice;
  const savingsPct = Math.round((savings / oldPrice) * 100);

  return wrapEmailLayout({
    badge: "PriceTrack Alert",
    heading: "Price just dropped!",
    gradient: "linear-gradient(135deg,#1a1754 0%,#2e28a0 50%,#5b21b6 100%)",
    bodyHtml: `
      <p style="margin:0 0 8px 0;color:#64748b;font-size:15px;">Hi${userName ? ` ${userName}` : ""},</p>
      <p style="margin:0 0 24px 0;color:#334155;font-size:15px;line-height:1.6;">
        Great news — a product you're tracking just dropped in price.
      </p>
      ${productCardHtml({
        productTitle,
        productImage,
        priceLineHtml: `
          <span style="color:#94a3b8;font-size:16px;text-decoration:line-through;margin-right:12px;">&#8377;${oldPrice.toLocaleString("en-IN")}</span>
          <span style="color:#4f46e5;font-size:22px;font-weight:700;">&#8377;${newPrice.toLocaleString("en-IN")}</span>
        `,
      })}
      <div style="background:#ecfdf5;border:1px solid #6ee7b7;border-radius:10px;padding:14px 20px;text-align:center;margin-bottom:24px;">
        <p style="margin:0;color:#065f46;font-size:15px;font-weight:600;">
          You save &#8377;${savings.toLocaleString("en-IN")} (${savingsPct}% off)
        </p>
      </div>
      ${ctaButtonHtml(productUrl, "View Deal Now")}
    `,
  });
};

export const buildTargetPriceEmail = ({ userName, productTitle, targetPrice, newPrice, productUrl, productImage }) =>
  wrapEmailLayout({
    badge: "Target Price Alert",
    heading: "Your target price is reached!",
    gradient: "linear-gradient(135deg,#065f46 0%,#059669 60%,#10b981 100%)",
    bodyHtml: `
      <p style="margin:0 0 8px 0;color:#64748b;font-size:15px;">Hi${userName ? ` ${userName}` : ""},</p>
      <p style="margin:0 0 24px 0;color:#334155;font-size:15px;line-height:1.6;">
        The product you set an alert for is now at or below your target price of <strong>&#8377;${targetPrice.toLocaleString("en-IN")}</strong>.
      </p>
      ${productCardHtml({
        productTitle,
        productImage,
        priceLineHtml: `<span style="color:#059669;font-size:22px;font-weight:700;">Now &#8377;${newPrice.toLocaleString("en-IN")}</span>`,
      })}
      ${ctaButtonHtml(productUrl, "Buy at Target Price")}
    `,
  });

export const buildStockAlertEmail = ({ userName, productTitle, inStock, currentPrice, productUrl, productImage }) =>
  wrapEmailLayout({
    badge: "Stock Availability Alert",
    heading: inStock ? "Back in Stock!" : "Currently Out of Stock",
    gradient: inStock
      ? "linear-gradient(135deg,#1e3a8a 0%,#2563eb 60%,#4f46e5 100%)"
      : "linear-gradient(135deg,#7f1d1d 0%,#b91c1c 60%,#ef4444 100%)",
    bodyHtml: `
      <p style="margin:0 0 8px 0;color:#64748b;font-size:15px;">Hi${userName ? ` ${userName}` : ""},</p>
      <p style="margin:0 0 24px 0;color:#334155;font-size:15px;line-height:1.6;">
        ${
          inStock
            ? "Good news! This tracked item is available to order again."
            : "Heads up — this tracked item is currently marked as out of stock."
        }
      </p>
      ${productCardHtml({
        productTitle,
        productImage,
        priceLineHtml: currentPrice
          ? `<span style="color:#1e293b;font-size:18px;font-weight:700;">&#8377;${currentPrice.toLocaleString("en-IN")}</span>`
          : "",
      })}
      ${ctaButtonHtml(productUrl, inStock ? "Grab It Now" : "Check Product Page")}
    `,
  });
