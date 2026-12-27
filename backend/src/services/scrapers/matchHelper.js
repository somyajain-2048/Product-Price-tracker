const ACCESSORY_WORDS = new Set([
  "case",
  "cover",
  "backcover",
  "bumper",
  "tempered",
  "glass",
  "guard",
  "protector",
  "skin",
  "pouch",
  "holster",
  "stand",
  "holder",
  "cable",
  "charger",
  "adapter",
  "strap",
  "band",
  "sleeve",
]);

const STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "from",
  "that",
  "this",
  "new",
  "latest",
  "edition",
  "series",
]);

const tokenize = (str) =>
  (str || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));

/**
 * Picks the candidate whose title best matches the search query,
 * prioritizing model numbers/alphanumeric tokens and penalizing
 * unrelated accessories (cases, covers, chargers) when not in query.
 */
export const pickBestMatch = (candidates, query) => {
  if (!candidates?.length) return null;

  const queryTokens = tokenize(query);
  if (!queryTokens.length) return candidates[0];

  const querySet = new Set(queryTokens);
  const brandToken = queryTokens[0];
  const modelTokens = queryTokens.filter((t) => /\d/.test(t));

  let best = null;
  let bestScore = -Infinity;

  for (const item of candidates) {
    if (!item?.title || !item?.currentPrice) continue;
    const titleTokens = tokenize(item.title);
    const titleSet = new Set(titleTokens);

    let overlap = 0;
    for (const qt of querySet) {
      if (titleSet.has(qt)) {
        overlap += /\d/.test(qt) ? 3 : 1.5;
      }
    }

    // Strongly prefer matching the primary brand/first keyword
    if (brandToken) {
      overlap += titleSet.has(brandToken) ? 4 : -5;
    }

    // Penalize if model/numeric tokens exist in query but none match
    const modelMatches = modelTokens.filter((m) => titleSet.has(m)).length;
    if (modelTokens.length > 0 && modelMatches === 0) {
      overlap -= 3;
    }

    // Penalize accessories unless the query itself is for an accessory
    let accessoryPenalty = 0;
    for (const tt of titleSet) {
      if (ACCESSORY_WORDS.has(tt) && !querySet.has(tt)) {
        accessoryPenalty += 6;
      }
    }

    const sponsoredPenalty = item.isSponsored ? 0.5 : 0;
    const score = overlap - accessoryPenalty - sponsoredPenalty;

    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

  // Do not return unrelated knockoffs or wrong-brand items
  if (!best || bestScore < 2) {
    return null;
  }

  const { isSponsored: _, ...cleanItem } = best;
  return cleanItem;
};
