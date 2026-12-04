import { describe, expect, it } from "vitest";
import {
  GS,
  batchLookalikeKey,
  gtinCheckDigit,
  isExpired,
  isValidGtin,
  matchAlert,
  matchStockItem,
  normalizeBatch,
  normalizeGtin,
  normalizeNafdacRegNo,
  parseGs1,
  parseGs1Date,
  parsePrintedDate,
  productNameKey,
  type AlertRule,
  type StockItem,
} from "../index";

// Real packs photographed in Ilorin on 30 Nov 2026 (see docs/log.md).
// Lofnac 100, imported, carries a GS1 DataMatrix:
//   GTIN 18906009232222, batch U3ACF024, mfg 04/2026, exp 03/2029,
//   NAFDAC Reg. No. 04-7290, back barcode EAN-13 8906009232225.
// Vatem-DS, made in Ilorin, no code, printed only:
//   NAFDAC Reg. No. A4-4719, batch VT10, mfg 18-8-26, exp 17-8-29.

describe("GTIN", () => {
  it("accepts the Lofnac DataMatrix GTIN and its back barcode", () => {
    expect(isValidGtin("18906009232222")).toBe(true);
    expect(isValidGtin("8906009232225")).toBe(true);
  });

  it("rejects a GTIN with a wrong check digit", () => {
    expect(isValidGtin("18906009232223")).toBe(false);
    expect(normalizeGtin("8906009232224")).toBeNull();
  });

  it("computes check digits", () => {
    expect(gtinCheckDigit("1890600923222")).toBe(2);
    expect(gtinCheckDigit("890600923222")).toBe(5);
  });

  it("pads to 14 digits", () => {
    expect(normalizeGtin("8906009232225")).toBe("08906009232225");
  });
});

describe("dates", () => {
  it("reads GS1 dates, with day 00 meaning end of month", () => {
    expect(parseGs1Date("290331")).toBe("2029-03-31");
    expect(parseGs1Date("290300")).toBe("2029-03-31");
    expect(parseGs1Date("280200")).toBe("2028-02-29"); // leap year
    expect(parseGs1Date("291340")).toBeNull();
  });

  it("reads dates as printed on Nigerian packs", () => {
    expect(parsePrintedDate("03/2029")).toBe("2029-03-31"); // Lofnac expiry
    expect(parsePrintedDate("04/2026")).toBe("2026-04-30"); // Lofnac mfg
    expect(parsePrintedDate("17-8-29")).toBe("2029-08-17"); // Vatem expiry
    expect(parsePrintedDate("18-8-26")).toBe("2026-08-18"); // Vatem mfg
    expect(parsePrintedDate("MAR 2029")).toBe("2029-03-31");
    expect(parsePrintedDate("Nov-27")).toBe("2027-11-30");
    expect(parsePrintedDate("2029-03")).toBe("2029-03-31");
    expect(parsePrintedDate("31/02/2029")).toBeNull();
    expect(parsePrintedDate("hello")).toBeNull();
  });

  it("knows when a pack has expired", () => {
    expect(isExpired("2026-11-30", "2026-12-04")).toBe(true);
    expect(isExpired("2029-03-31", "2026-12-04")).toBe(false);
  });
});

describe("identifiers", () => {
  it("normalises batch numbers", () => {
    expect(normalizeBatch("B.No.: u3acf 024")).toBe("U3ACF024");
    expect(normalizeBatch("Batch No. VT10")).toBe("VT10");
    expect(normalizeBatch("ac3n")).toBe("AC3N");
  });

  it("builds lookalike keys for easily confused characters", () => {
    expect(batchLookalikeKey("VTIO")).toBe(batchLookalikeKey("VT10"));
    expect(batchLookalikeKey("AC3N")).not.toBe(batchLookalikeKey("AC4N"));
  });

  it("normalises NAFDAC numbers", () => {
    expect(normalizeNafdacRegNo("NAFDAC Reg. No. : 04-7290")).toBe("04-7290");
    expect(normalizeNafdacRegNo("NAFDAC REG. NO.: A4-4719")).toBe("A4-4719");
    expect(normalizeNafdacRegNo("a4 4719")).toBe("A4-4719");
    expect(normalizeNafdacRegNo("no number here")).toBeNull();
  });

  it("builds product name keys", () => {
    expect(productNameKey("Augmentin 625mg Tablets")).toBe("augmentin 625mg");
    expect(productNameKey("AUGMENTIN 625 MG tabs")).toBe("augmentin 625mg");
  });
});

describe("GS1 DataMatrix parsing", () => {
  const lofnacRaw = `]d2011890600923222217290331` + `10U3ACF024${GS}21L16Q9B1EBDD9QA`;

  it("parses the Lofnac pack code", () => {
    const r = parseGs1(lofnacRaw);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data.gtin).toBe("18906009232222");
    expect(r.data.expiry).toBe("2029-03-31");
    expect(r.data.batch).toBe("U3ACF024");
    expect(r.data.serial).toBe("L16Q9B1EBDD9QA");
  });

  it("parses the human readable form", () => {
    const r = parseGs1("(01)18906009232222(17)290300(10)U3ACF024(21)L16Q9B1EBDD9QA");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data.expiry).toBe("2029-03-31");
    expect(r.data.batch).toBe("U3ACF024");
  });

  it("accepts serial before batch", () => {
    const r = parseGs1(`011890600923222221SERIAL123${GS}10U3ACF024`);
    expect(r.ok && r.data.batch).toBe("U3ACF024");
    expect(r.ok && r.data.serial).toBe("SERIAL123");
  });

  it("rejects a code with a wrong GTIN check digit", () => {
    const r = parseGs1("011890600923222310ABC");
    expect(r.ok).toBe(false);
  });

  it("rejects a plain QR link or text", () => {
    expect(parseGs1("https://example.com").ok).toBe(false);
    expect(parseGs1("").ok).toBe(false);
  });
});

function stock(
  partial: Partial<StockItem> & Pick<StockItem, "id" | "productName" | "batch">,
): StockItem {
  return {
    shopId: "shop-1",
    qty: 3,
    source: "manual",
    status: "active",
    receivedAt: "2026-12-04T08:00:00Z",
    ...partial,
  };
}

const augmentinAlert: AlertRule = {
  id: "nafdac-augmentin-ac3n",
  category: "counterfeit",
  products: [{ name: "Augmentin 625mg Tablets" }],
  batchRule: { kind: "exact", batches: ["AC3N"] },
  instruction: "Do not sell. Quarantine and report.",
  sourceUrl: "https://nafdac.gov.ng/",
};

describe("matcher", () => {
  it("matches by name and batch as a possible match", () => {
    const m = matchStockItem(
      augmentinAlert,
      stock({ id: "a", productName: "AUGMENTIN 625 MG tabs", batch: "ac3n" }),
    );
    expect(m?.confidence).toBe("possible");
  });

  it("matches strongly when the NAFDAC number and batch match", () => {
    const rule: AlertRule = {
      ...augmentinAlert,
      products: [{ name: "Augmentin 625mg", nafdacRegNo: "A4-0001" }],
    };
    const m = matchStockItem(
      rule,
      stock({ id: "a", productName: "Augmentin", nafdacRegNo: "A4-0001", batch: "AC3N" }),
    );
    expect(m?.confidence).toBe("strong");
  });

  it("matches exactly when the GTIN and batch match, even across pack levels", () => {
    const rule: AlertRule = {
      ...augmentinAlert,
      products: [{ name: "Lofnac 100", gtin: "08906009232225" }],
      batchRule: { kind: "exact", batches: ["U3ACF024"] },
    };
    const m = matchStockItem(
      rule,
      stock({ id: "l", productName: "Lofnac 100", gtin: "18906009232222", batch: "U3ACF024" }),
    );
    expect(m?.confidence).toBe("exact");
  });

  it("does not match a different batch", () => {
    expect(
      matchStockItem(
        augmentinAlert,
        stock({ id: "a", productName: "Augmentin 625mg", batch: "AC4N" }),
      ),
    ).toBeNull();
  });

  it("treats a lookalike batch as only possible", () => {
    const rule: AlertRule = {
      ...augmentinAlert,
      products: [{ name: "Vatem-DS", nafdacRegNo: "A4-4719" }],
      batchRule: { kind: "exact", batches: ["VT10"] },
    };
    const m = matchStockItem(
      rule,
      stock({ id: "v", productName: "Vatem-DS", nafdacRegNo: "A4-4719", batch: "VTIO" }),
    );
    expect(m?.confidence).toBe("possible");
  });

  it("does not match when both NAFDAC numbers exist and differ", () => {
    const rule: AlertRule = {
      ...augmentinAlert,
      products: [{ name: "Augmentin 625mg", nafdacRegNo: "A4-0001" }],
    };
    expect(
      matchStockItem(
        rule,
        stock({ id: "a", productName: "Augmentin 625mg", nafdacRegNo: "A4-9999", batch: "AC3N" }),
      ),
    ).toBeNull();
  });

  it("handles a starts-with rule with an expiry limit (Citro-Soda style)", () => {
    const rule: AlertRule = {
      ...augmentinAlert,
      id: "citro",
      category: "recall",
      products: [{ name: "Citro-Soda" }],
      batchRule: { kind: "prefix", prefixes: ["C"] },
      expiryOnOrBefore: "2027-11-30",
    };
    const inside = stock({
      id: "c1",
      productName: "Citro-Soda",
      batch: "C2291",
      expDate: "2027-06-30",
    });
    const later = stock({
      id: "c2",
      productName: "Citro-Soda",
      batch: "C3001",
      expDate: "2028-01-31",
    });
    const other = stock({
      id: "c3",
      productName: "Citro-Soda",
      batch: "D1000",
      expDate: "2027-06-30",
    });
    const results = matchAlert(rule, [inside, later, other]);
    expect(results.map((r) => r.stockItemId)).toEqual(["c1"]);
  });

  it("ignores sold out stock", () => {
    expect(
      matchStockItem(
        augmentinAlert,
        stock({ id: "a", productName: "Augmentin 625mg", batch: "AC3N", status: "sold_out" }),
      ),
    ).toBeNull();
  });

  it("sorts strongest matches first", () => {
    const rule: AlertRule = {
      ...augmentinAlert,
      products: [{ name: "Augmentin 625mg", nafdacRegNo: "A4-0001" }, { name: "Augmentin 625mg" }],
    };
    const results = matchAlert(rule, [
      stock({ id: "weak", productName: "Augmentin 625mg", batch: "AC3N" }),
      stock({ id: "strong", productName: "Augmentin", nafdacRegNo: "A4-0001", batch: "AC3N" }),
    ]);
    expect(results.map((r) => r.confidence)).toEqual(["strong", "possible"]);
  });
});
