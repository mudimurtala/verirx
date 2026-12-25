/**
 * Decides whether a shop's stock is covered by an alert, and how sure we are.
 * Pure function: same input, same output, no network.
 */

import { gtinItemKey } from "./gtin";
import { batchLookalikeKey, normalizeBatch, productNameKey } from "./identifiers";
import type { AlertProduct, AlertRule, Confidence, MatchResult, StockItem } from "./types";

const RANK: Record<Confidence, number> = { possible: 1, strong: 2, exact: 3 };

function weaker(a: Confidence, b: Confidence): Confidence {
  return RANK[a] <= RANK[b] ? a : b;
}

function productMatch(
  item: StockItem,
  product: AlertProduct,
): { level: Confidence; reason: string } | null {
  if (item.gtin && product.gtin) {
    if (gtinItemKey(item.gtin) === gtinItemKey(product.gtin))
      return { level: "exact", reason: "GTIN matches" };
    return null; // both have GTINs and they differ: different products
  }
  if (item.nafdacRegNo && product.nafdacRegNo) {
    if (item.nafdacRegNo === product.nafdacRegNo)
      return { level: "strong", reason: "NAFDAC number matches" };
    return null;
  }
  const itemName = productNameKey(item.productName);
  const alertName = productNameKey(product.name);
  if (
    itemName.length > 0 &&
    (itemName === alertName ||
      itemName.startsWith(`${alertName} `) ||
      alertName.startsWith(`${itemName} `))
  ) {
    return { level: "possible", reason: "Product name matches" };
  }
  return null;
}

function batchMatch(
  item: StockItem,
  rule: AlertRule,
): { level: Confidence; reason: string } | null {
  const batch = normalizeBatch(item.batch);
  const br = rule.batchRule;
  switch (br.kind) {
    case "all":
      return { level: "exact", reason: "Alert covers all batches" };
    case "prefix": {
      const hit = br.prefixes.map(normalizeBatch).find((p) => p.length > 0 && batch.startsWith(p));
      return hit ? { level: "exact", reason: `Batch starts with ${hit}` } : null;
    }
    case "exact": {
      const listed = br.batches.map(normalizeBatch);
      if (listed.includes(batch)) return { level: "exact", reason: "Batch number matches" };
      const key = batchLookalikeKey(batch);
      const near = listed.find((b) => batchLookalikeKey(b) === key);
      return near ? { level: "possible", reason: `Batch looks like ${near}` } : null;
    }
  }
}

function expiryAllows(item: StockItem, rule: AlertRule): { ok: boolean; reason?: string } {
  if (!rule.expiryOnOrBefore && !rule.expiryOnOrAfter) return { ok: true };
  if (!item.expDate) return { ok: true, reason: "Expiry unknown, alert limits expiry" };
  if (rule.expiryOnOrBefore && item.expDate > rule.expiryOnOrBefore) return { ok: false };
  if (rule.expiryOnOrAfter && item.expDate < rule.expiryOnOrAfter) return { ok: false };
  return { ok: true, reason: "Expiry is inside the alert's window" };
}

/** Returns a match for one stock item, or null if the alert doesn't cover it. */
export function matchStockItem(rule: AlertRule, item: StockItem): MatchResult | null {
  if (item.status === "sold_out") return null;

  let best: { level: Confidence; reason: string } | null = null;
  for (const product of rule.products) {
    const m = productMatch(item, product);
    if (m && (!best || RANK[m.level] > RANK[best.level])) best = m;
  }
  if (!best) return null;

  const b = batchMatch(item, rule);
  if (!b) return null;

  const exp = expiryAllows(item, rule);
  if (!exp.ok) return null;

  let confidence = weaker(best.level, b.level);
  const reasons = [best.reason, b.reason];
  if (exp.reason) {
    reasons.push(exp.reason);
    if (!item.expDate) confidence = weaker(confidence, "strong");
  }
  return { stockItemId: item.id, confidence, reasons };
}

/** Matches an alert against many stock items, strongest first. */
export function matchAlert(rule: AlertRule, items: StockItem[]): MatchResult[] {
  return items
    .map((item) => matchStockItem(rule, item))
    .filter((m): m is MatchResult => m !== null)
    .sort((a, b) => RANK[b.confidence] - RANK[a.confidence]);
}
