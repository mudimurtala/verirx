/**
 * Parser for GS1 element strings, the data inside a GS1 DataMatrix on a pack.
 *
 * A scanner returns something like
 *   "]d2" + "0118906009232222" + "17290331" + "10U3ACF024" + GS + "21L16Q9..."
 * where each piece starts with an Application Identifier (AI):
 *   (01) GTIN, 14 digits      (17) expiry YYMMDD
 *   (11) production YYMMDD    (10) batch, up to 20 characters
 *   (21) serial, up to 20 characters
 * Variable length fields end with the GS character (ASCII 29) or at the end.
 * The human readable form "(01)18906009232222(17)290331(10)U3ACF024" is
 * accepted too.
 */

import { normalizeGtin } from "./gtin";
import { parseGs1Date, type IsoDate } from "./dates";

export const GS = "\u001d";

export interface Gs1Data {
  gtin?: string;
  expiry?: IsoDate;
  productionDate?: IsoDate;
  batch?: string;
  serial?: string;
  /** Every AI found, raw, including ones we don't use yet. */
  raw: Record<string, string>;
}

export type Gs1Result = { ok: true; data: Gs1Data } | { ok: false; error: string };

/** Fixed lengths of the AIs we may meet on medicine packs. */
const FIXED_LENGTH: Record<string, number> = {
  "00": 18,
  "01": 14,
  "02": 14,
  "11": 6,
  "12": 6,
  "13": 6,
  "15": 6,
  "16": 6,
  "17": 6,
};

/** AIs with variable length and their maximum length. */
const VARIABLE_MAX: Record<string, number> = {
  "10": 20,
  "21": 20,
  "22": 20,
  "240": 30,
  "241": 30,
  "710": 20,
  "711": 20,
  "712": 20,
  "713": 20,
  "714": 20,
};

function stripSymbologyPrefix(input: string): string {
  // Scanners may prefix "]d2" (DataMatrix) or "]C1" / "]Q3"; some send a leading GS (FNC1).
  return input.replace(/^\](?:d2|C1|Q3|e0)/, "").replace(new RegExp(`^${GS}+`), "");
}

function parseBracketed(input: string): Record<string, string> | null {
  const parts = [...input.matchAll(/\((\d{2,4})\)([^(]*)/g)];
  if (parts.length === 0) return null;
  const raw: Record<string, string> = {};
  for (const p of parts) {
    const ai = p[1] ?? "";
    raw[ai] = (p[2] ?? "").trim();
  }
  return raw;
}

function parseRawString(input: string): Record<string, string> | string {
  const raw: Record<string, string> = {};
  let i = 0;
  while (i < input.length) {
    if (input[i] === GS) {
      i++;
      continue;
    }
    const ai2 = input.slice(i, i + 2);
    const ai3 = input.slice(i, i + 3);
    let ai: string;
    if (FIXED_LENGTH[ai2] !== undefined || VARIABLE_MAX[ai2] !== undefined) ai = ai2;
    else if (VARIABLE_MAX[ai3] !== undefined) ai = ai3;
    else return `Unknown application identifier at position ${i} ("${input.slice(i, i + 4)}")`;

    i += ai.length;
    const fixed = FIXED_LENGTH[ai];
    if (fixed !== undefined) {
      const value = input.slice(i, i + fixed);
      if (value.length !== fixed) return `AI (${ai}) is too short`;
      raw[ai] = value;
      i += fixed;
    } else {
      const end = input.indexOf(GS, i);
      const value = end === -1 ? input.slice(i) : input.slice(i, end);
      const max = VARIABLE_MAX[ai] ?? 20;
      if (value.length === 0 || value.length > max) return `AI (${ai}) has an invalid length`;
      raw[ai] = value;
      i += value.length;
    }
  }
  return raw;
}

export function parseGs1(input: string): Gs1Result {
  const cleaned = stripSymbologyPrefix(input.trim());
  if (cleaned.length === 0) return { ok: false, error: "Empty code" };

  const parsed = cleaned.startsWith("(") ? parseBracketed(cleaned) : parseRawString(cleaned);
  if (parsed === null) return { ok: false, error: "No GS1 data found" };
  if (typeof parsed === "string") return { ok: false, error: parsed };

  const data: Gs1Data = { raw: parsed };

  const gtinRaw = parsed["01"];
  if (gtinRaw !== undefined) {
    const gtin = normalizeGtin(gtinRaw);
    if (gtin === null) return { ok: false, error: "GTIN check digit is wrong" };
    data.gtin = gtin;
  }

  const expRaw = parsed["17"];
  if (expRaw !== undefined) {
    const expiry = parseGs1Date(expRaw);
    if (expiry === null) return { ok: false, error: "Expiry date is not a valid date" };
    data.expiry = expiry;
  }

  const prodRaw = parsed["11"];
  if (prodRaw !== undefined) {
    const productionDate = parseGs1Date(prodRaw);
    if (productionDate !== null) data.productionDate = productionDate;
  }

  const batch = parsed["10"];
  if (batch !== undefined) data.batch = batch;
  const serial = parsed["21"];
  if (serial !== undefined) data.serial = serial;

  if (data.gtin === undefined && data.batch === undefined) {
    return { ok: false, error: "Code has neither a GTIN nor a batch number" };
  }
  return { ok: true, data };
}
