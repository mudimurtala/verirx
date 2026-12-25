/**
 * Receiving stock: what a shop records when a batch arrives.
 * Pure: zod and core helpers only. firestore.rules checks the same
 * things again, because the browser can never be trusted on its own.
 */

import { z } from "zod";
import { isExpired, parsePrintedDate, type IsoDate } from "./dates";
import type { ScannedCode } from "./codes";
import type { Gs1Data } from "./gs1";
import { normalizeGtin } from "./gtin";
import { normalizeBatch, normalizeNafdacRegNo } from "./identifiers";

export const STOCK_SOURCES = ["scan", "manual"] as const;
export type ReceiveSource = (typeof STOCK_SOURCES)[number];

export const MAX_QTY = 100000;

/** What the receive form holds. Everything is text until it is checked. */
export interface StockFormValues {
  productName: string;
  nafdacRegNo: string;
  gtin: string;
  batch: string;
  expDate: string;
  mfgDate: string;
  serial: string;
  qty: string;
  source: ReceiveSource;
}

export const EMPTY_STOCK_FORM: StockFormValues = {
  productName: "",
  nafdacRegNo: "",
  gtin: "",
  batch: "",
  expDate: "",
  mfgDate: "",
  serial: "",
  qty: "1",
  source: "manual",
};

/** An empty string means "not on the pack". */
const optionalText = (max: number, tooLong: string) => z.string().trim().max(max, tooLong);

const printedDate = (label: string) =>
  z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (v === "") return "";
      const iso = parsePrintedDate(v);
      if (iso === null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Write the ${label} like 03/2029 (or just 032029)`,
        });
        return z.NEVER;
      }
      return iso;
    });

export const stockInputSchema = z
  .object({
    productName: z
      .string()
      .trim()
      .min(1, "Enter the product name")
      .min(2, "Product name is too short")
      .max(120, "Product name is too long"),
    nafdacRegNo: z
      .string()
      .trim()
      .transform((v, ctx) => {
        if (v === "") return "";
        const reg = normalizeNafdacRegNo(v);
        if (reg === null) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "NAFDAC numbers look like 04-7290 or A4-4719",
          });
          return z.NEVER;
        }
        return reg;
      }),
    gtin: z
      .string()
      .trim()
      .transform((v, ctx) => {
        if (v === "") return "";
        const gtin = normalizeGtin(v);
        if (gtin === null) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, message: "This barcode number isn't valid" });
          return z.NEVER;
        }
        return gtin;
      }),
    batch: z
      .string()
      .transform((v) => normalizeBatch(v))
      .pipe(
        z
          .string()
          .min(1, "Enter the batch number")
          .max(20, "Batch numbers are at most 20 characters"),
      ),
    expDate: printedDate("expiry date"),
    mfgDate: printedDate("manufacture date"),
    serial: optionalText(20, "Serial number is too long"),
    qty: z
      .string()
      .trim()
      .transform((v, ctx) => {
        const n = /^\d+$/.test(v) ? Number(v) : NaN;
        if (!Number.isInteger(n) || n < 1 || n > MAX_QTY) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Enter how many packs, from 1 to ${MAX_QTY}`,
          });
          return z.NEVER;
        }
        return n;
      }),
    source: z.enum(STOCK_SOURCES),
  })
  .superRefine((d, ctx) => {
    if (d.mfgDate !== "" && d.expDate !== "" && d.mfgDate > d.expDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["mfgDate"],
        message: "Manufacture date is after the expiry date",
      });
    }
  });

export type StockDetails = z.output<typeof stockInputSchema>;

/** Fills the form from a scanned GS1 code, keeping what the user typed. */
export function stockFormFromGs1(current: StockFormValues, data: Gs1Data): StockFormValues {
  return {
    ...current,
    gtin: data.gtin ?? current.gtin,
    batch: data.batch ?? current.batch,
    expDate: data.expiry ?? current.expDate,
    mfgDate: data.productionDate ?? current.mfgDate,
    serial: data.serial ?? current.serial,
    source: "scan",
  };
}

/**
 * Fills the form from any scanned code. Returns null when the code
 * carries nothing we can use, so the form stays as it was.
 */
export function stockFormFromCode(
  current: StockFormValues,
  code: ScannedCode,
): StockFormValues | null {
  if (code.kind === "gs1") return stockFormFromGs1(current, code.data);
  if (code.kind === "gtin") {
    return {
      ...current,
      gtin: code.gtin,
      productName:
        current.productName.trim() === "" && code.nameHint ? code.nameHint : current.productName,
      source: "scan",
    };
  }
  return null;
}

export type StockWarning = "expired" | "expires_soon" | "no_expiry" | "no_product_id";

/** Things worth showing on the confirm screen. None of them block saving. */
export function stockWarnings(d: StockDetails, today?: IsoDate): StockWarning[] {
  const warnings: StockWarning[] = [];
  if (d.expDate === "") warnings.push("no_expiry");
  else if (isExpired(d.expDate, today)) warnings.push("expired");
  else if (d.expDate < addMonths(today ?? new Date().toISOString().slice(0, 10), 3))
    warnings.push("expires_soon");
  if (d.nafdacRegNo === "" && d.gtin === "") warnings.push("no_product_id");
  return warnings;
}

function addMonths(iso: IsoDate, months: number): IsoDate {
  const [y, m, day] = iso.split("-").map(Number) as [number, number, number];
  const d = new Date(Date.UTC(y, m - 1 + months, day));
  return d.toISOString().slice(0, 10);
}

export const STOCK_WARNING_TEXT: Record<StockWarning, string> = {
  expired: "This batch has already expired. Don't sell it.",
  expires_soon: "This batch expires within 3 months.",
  no_expiry: "No expiry date. We can still match recalls, but can't warn you before it expires.",
  no_product_id:
    "No NAFDAC number or barcode. Recall matches on the name alone are less certain, so add the NAFDAC number if you can find it.",
};
