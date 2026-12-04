/**
 * Core domain types. Plain data only, no infrastructure.
 */

import type { IsoDate } from "./dates";

export type StockSource = "scan" | "photo" | "manual";
export type StockStatus = "active" | "quarantined" | "sold_out";

/** One batch of one product received by one shop. */
export interface StockItem {
  id: string;
  shopId: string;
  productName: string;
  nafdacRegNo?: string; // normalised, e.g. "04-7290"
  gtin?: string; // 14 digits
  batch: string; // normalised, e.g. "U3ACF024"
  mfgDate?: IsoDate;
  expDate?: IsoDate;
  serial?: string;
  qty: number;
  source: StockSource;
  status: StockStatus;
  receivedAt: string; // ISO timestamp
}

export type AlertCategory = "recall" | "counterfeit" | "watchlist" | "advisory";

/** Which batches an alert covers. */
export type BatchRule =
  | { kind: "exact"; batches: string[] } // normalised batch numbers
  | { kind: "prefix"; prefixes: string[] } // e.g. all batches starting with "C"
  | { kind: "all" }; // every batch of the product

export interface AlertProduct {
  name: string;
  nafdacRegNo?: string;
  gtin?: string;
}

/** An approved, structured NAFDAC alert. */
export interface AlertRule {
  id: string;
  category: AlertCategory;
  products: AlertProduct[];
  batchRule: BatchRule;
  /** Optional limits on the pack's expiry date, inclusive. */
  expiryOnOrBefore?: IsoDate;
  expiryOnOrAfter?: IsoDate;
  instruction: string;
  sourceUrl: string;
}

/**
 * How sure we are that a stock item is covered by an alert.
 * exact:    GTIN and batch match
 * strong:   NAFDAC number and batch match
 * possible: only the name matches, or the batch only matches as a lookalike
 */
export type Confidence = "exact" | "strong" | "possible";

export interface MatchResult {
  stockItemId: string;
  confidence: Confidence;
  reasons: string[];
}
