/**
 * Works out what a scanned code means for receiving stock.
 * Packs in Nigeria carry many kinds of codes: GS1 DataMatrix (everything),
 * plain EAN-13 barcodes (product only), QR codes with a barcode number and
 * the product name, GS1 Digital Link web addresses, and private codes that
 * mean nothing to us. Pure: no camera or browser code here.
 */

import { parseGs1, type Gs1Data } from "./gs1";
import { normalizeGtin } from "./gtin";

export type ScannedCode =
  /** GS1 data: barcode number and often batch, expiry and serial. */
  | { kind: "gs1"; data: Gs1Data }
  /** Only the product barcode number. Batch and expiry must be typed. */
  | { kind: "gtin"; gtin: string; nameHint?: string }
  /** A code we can't use, such as a maker's private number. */
  | { kind: "unknown"; text: string };

const MAX_NAME_HINT = 120;

export function interpretCode(input: string): ScannedCode {
  const text = input.trim();

  // A bare barcode number, as printed under EAN-13, EAN-8 or UPC-A barcodes.
  if (/^\d{8,14}$/.test(text)) {
    const gtin = normalizeGtin(text);
    if (gtin) return { kind: "gtin", gtin };
    return { kind: "unknown", text };
  }

  const fromLink = parseDigitalLink(text);
  if (fromLink) return fromLink;

  const gs1 = parseGs1(text);
  if (gs1.ok) return { kind: "gs1", data: gs1.data };

  // A QR code that starts with a barcode number, sometimes followed by the
  // product name on the next lines (seen on Aceclomol tablets).
  const lead = /^(\d{8,14})(?:\s+([\s\S]*))?$/.exec(text);
  if (lead) {
    const gtin = normalizeGtin(lead[1] ?? "");
    if (gtin) {
      const nameHint = firstNameLine(lead[2] ?? "");
      return nameHint ? { kind: "gtin", gtin, nameHint } : { kind: "gtin", gtin };
    }
  }

  return { kind: "unknown", text };
}

/** The first line that looks like a product name (has letters). */
function firstNameLine(rest: string): string | undefined {
  for (const line of rest.split(/\r?\n/)) {
    const clean = line.replace(/\s+/g, " ").trim();
    if (/[A-Za-z]{2,}/.test(clean)) return clean.slice(0, MAX_NAME_HINT);
  }
  return undefined;
}

/**
 * GS1 Digital Link: a web address that carries GS1 data, for example
 * https://id.gs1.org/01/09506000134352/10/ABC123?17=290331
 * Newer packs use this inside a QR code.
 */
function parseDigitalLink(text: string): ScannedCode | null {
  if (!/^https?:\/\//i.test(text)) return null;
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return null;
  }
  const parts = url.pathname.split("/").filter(Boolean).map(decodeURIComponent);
  const start = parts.indexOf("01");
  if (start === -1) return null;

  const ais: Record<string, string> = {};
  for (let i = start; i + 1 < parts.length; i += 2) {
    const ai = parts[i] ?? "";
    if (["01", "10", "21"].includes(ai)) ais[ai] = parts[i + 1] ?? "";
  }
  for (const ai of ["10", "11", "17", "21"]) {
    const v = url.searchParams.get(ai);
    if (v && ais[ai] === undefined) ais[ai] = v;
  }
  if (!ais["01"]) return null;

  const bracketed = Object.entries(ais)
    .map(([ai, v]) => `(${ai})${v}`)
    .join("");
  const gs1 = parseGs1(bracketed);
  return gs1.ok ? { kind: "gs1", data: gs1.data } : null;
}

const RANK: Record<ScannedCode["kind"], number> = { gs1: 0, gtin: 1, unknown: 2 };

/**
 * A pack can show several codes in one camera frame (a barcode and a
 * square code). Picks the most useful: GS1 data first, then a plain
 * barcode number. Null when nothing was read.
 */
export function bestCode(texts: readonly string[]): ScannedCode | null {
  let best: ScannedCode | null = null;
  for (const text of texts) {
    const code = interpretCode(text);
    if (best === null || RANK[code.kind] < RANK[best.kind]) best = code;
    if (best.kind === "gs1" && best.data.batch) break;
  }
  return best;
}
