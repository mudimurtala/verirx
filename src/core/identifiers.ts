/**
 * Normalising batch numbers, NAFDAC numbers and product names so the same
 * thing always compares equal, however it was printed or typed.
 */

/** Labels printed in front of a batch number that are not part of it. */
const BATCH_LABEL = /^(?:B\.?\s*NO\.?|BATCH\s*(?:NO\.?|NUMBER)?|LOT\s*(?:NO\.?)?)\s*[:.]?\s*/;

/**
 * Uppercase, label removed, and only letters and digits kept.
 * Example: "B.No.: u3acf 024" becomes "U3ACF024".
 */
export function normalizeBatch(raw: string): string {
  const upper = raw.trim().toUpperCase();
  return upper.replace(BATCH_LABEL, "").replace(/[^A-Z0-9]/g, "");
}

/**
 * Characters that are easy to confuse on dot-matrix print or in a photo.
 * Two batches with the same lookalike key might be the same batch,
 * so a match on this key is only ever a "possible" match.
 */
const LOOKALIKES: Record<string, string> = {
  O: "0",
  Q: "0",
  D: "0",
  I: "1",
  L: "1",
  Z: "2",
  S: "5",
  B: "8",
  G: "6",
};

export function batchLookalikeKey(normalizedBatch: string): string {
  return [...normalizedBatch].map((ch) => LOOKALIKES[ch] ?? ch).join("");
}

/**
 * NAFDAC registration numbers look like "04-7290" or "A4-4719".
 * Returns "04-7290" style, or null if no number is found.
 * Example: "NAFDAC Reg. No.: a4 4719" becomes "A4-4719".
 */
export function normalizeNafdacRegNo(raw: string): string | null {
  const upper = raw.toUpperCase().replace(/NAFDAC|REG(?:ISTRATION)?\.?|NO\.?|NUMBER|:/g, " ");
  const m = /\b([A-Z0-9]{2,3})\s*[-–\s]\s*(\d{4,5})\b/.exec(upper);
  if (!m) return null;
  return `${m[1]}-${m[2]}`;
}

/**
 * Product name key for loose matching: lowercase words, punctuation and
 * pack words removed, strengths kept. "Augmentin 625mg Tablets" becomes
 * "augmentin 625mg".
 */
const NOISE_WORDS = new Set([
  "tablet",
  "tablets",
  "tab",
  "tabs",
  "capsule",
  "capsules",
  "cap",
  "caps",
  "bp",
  "usp",
  "the",
]);

export function productNameKey(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/(\d)\s+(mg|g|ml|mcg|iu)\b/g, "$1$2")
    .replace(/[^a-z0-9/ ]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 0 && !NOISE_WORDS.has(w))
    .join(" ");
}
