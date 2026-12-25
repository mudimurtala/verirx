import { describe, expect, it } from "vitest";
import {
  EMPTY_STOCK_FORM,
  parseGs1,
  stockFormFromGs1,
  stockInputSchema,
  stockWarnings,
  type StockFormValues,
} from "../index";

const form = (over: Partial<StockFormValues> = {}): StockFormValues => ({
  ...EMPTY_STOCK_FORM,
  productName: "Lofnac 100mg Suppositories",
  nafdacRegNo: "NAFDAC Reg. No.: a4 4719",
  batch: "B.No.: u3acf 024",
  expDate: "03/2029",
  qty: "10",
  ...over,
});

describe("stock form", () => {
  it("normalises what was typed", () => {
    const r = stockInputSchema.safeParse(form());
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data).toMatchObject({
      nafdacRegNo: "A4-4719",
      batch: "U3ACF024",
      expDate: "2029-03-31",
      mfgDate: "",
      gtin: "",
      qty: 10,
      source: "manual",
    });
  });

  it("allows a missing NAFDAC number, barcode and dates", () => {
    const r = stockInputSchema.safeParse(form({ nafdacRegNo: "", expDate: "" }));
    expect(r.success).toBe(true);
  });

  it("rejects bad input with friendly messages", () => {
    const r = stockInputSchema.safeParse(
      form({ productName: " ", batch: "  ", expDate: "soon", qty: "0", nafdacRegNo: "123" }),
    );
    expect(r.success).toBe(false);
    if (r.success) return;
    const byField: Record<string, string> = {};
    for (const i of r.error.issues) byField[String(i.path[0])] ??= i.message;
    expect(byField["productName"]).toBe("Enter the product name");
    expect(byField["batch"]).toBe("Enter the batch number");
    expect(byField["expDate"]).toMatch(/03\/2029/);
    expect(byField["qty"]).toMatch(/from 1/);
    expect(byField["nafdacRegNo"]).toMatch(/04-7290/);
  });

  it("rejects decimals, huge quantities and a wrong barcode", () => {
    expect(stockInputSchema.safeParse(form({ qty: "2.5" })).success).toBe(false);
    expect(stockInputSchema.safeParse(form({ qty: "100001" })).success).toBe(false);
    expect(stockInputSchema.safeParse(form({ gtin: "8906009232226" })).success).toBe(false);
    const ok = stockInputSchema.safeParse(form({ gtin: "8906009232225" }));
    expect(ok.success && ok.data.gtin).toBe("08906009232225");
  });

  it("rejects a manufacture date after the expiry date", () => {
    const r = stockInputSchema.safeParse(form({ mfgDate: "04/2029" }));
    expect(r.success).toBe(false);
  });

  it("fills from a scanned DataMatrix", () => {
    const scan = parseGs1("]d2011890600923222217290331" + "10U3ACF024\u001d21L16Q9");
    expect(scan.ok).toBe(true);
    if (!scan.ok) return;
    const filled = stockFormFromGs1({ ...EMPTY_STOCK_FORM, productName: "Lofnac" }, scan.data);
    expect(filled).toMatchObject({
      productName: "Lofnac",
      gtin: "18906009232222",
      batch: "U3ACF024",
      expDate: "2029-03-31",
      serial: "L16Q9",
      source: "scan",
    });
    const r = stockInputSchema.safeParse(filled);
    expect(r.success).toBe(true);
  });
});

describe("stock warnings", () => {
  const parse = (over: Partial<StockFormValues>) => {
    const r = stockInputSchema.safeParse(form(over));
    if (!r.success) throw new Error("bad fixture");
    return r.data;
  };

  it("warns about expired and soon-expiring batches", () => {
    expect(stockWarnings(parse({ expDate: "11/2026" }), "2026-12-24")).toContain("expired");
    expect(stockWarnings(parse({ expDate: "02/2027" }), "2026-12-24")).toContain("expires_soon");
    expect(stockWarnings(parse({}), "2026-12-24")).toEqual([]);
  });

  it("warns when there is no expiry or product id", () => {
    const w = stockWarnings(parse({ expDate: "", nafdacRegNo: "" }), "2026-12-24");
    expect(w).toEqual(["no_expiry", "no_product_id"]);
  });
});

describe("stock form dates typed without a slash", () => {
  it("accepts expiry and manufacture dates typed as digits", () => {
    const r = stockInputSchema.safeParse(form({ expDate: "102028", mfgDate: "112025" }));
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.expDate).toBe("2028-10-31");
      expect(r.data.mfgDate).toBe("2025-11-30");
    }
  });
});
