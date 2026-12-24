import { describe, expect, it } from "vitest";
import { EMPTY_STOCK_FORM, bestCode, interpretCode, stockFormFromCode } from "../index";

// Real codes read from packs in Daura, 24 Dec 2026.
const RBCARE_EAN = "8904181403891";
const ACECLOMOL_QR =
  "8908011059418" +
  " ".repeat(40) +
  "\nACECLOMOL TABLTES\nAceclofenac BP 100 mg \nParacetamol BP 500 mg";
const LEVOFLOXACIN_QR = "28904281602224";

describe("interpretCode", () => {
  it("reads a plain EAN-13 barcode as a product number", () => {
    expect(interpretCode(RBCARE_EAN)).toEqual({ kind: "gtin", gtin: "08904181403891" });
  });

  it("reads a QR code with a barcode number and the product name", () => {
    expect(interpretCode(ACECLOMOL_QR)).toEqual({
      kind: "gtin",
      gtin: "08908011059418",
      nameHint: "ACECLOMOL TABLTES",
    });
  });

  it("does not trust a private number that fails the barcode check", () => {
    expect(interpretCode(LEVOFLOXACIN_QR)).toEqual({ kind: "unknown", text: LEVOFLOXACIN_QR });
    expect(interpretCode("https://example.com/verify?id=123").kind).toBe("unknown");
    expect(interpretCode("hello").kind).toBe("unknown");
  });

  it("reads a GS1 DataMatrix in raw and bracketed form", () => {
    for (const text of [
      "]d2011890600923222217290331" + "10U3ACF024\u001d21L16Q9",
      "(01)18906009232222(17)290331(10)U3ACF024(21)L16Q9",
    ]) {
      const code = interpretCode(text);
      expect(code.kind).toBe("gs1");
      if (code.kind === "gs1") {
        expect(code.data).toMatchObject({
          gtin: "18906009232222",
          batch: "U3ACF024",
          expiry: "2029-03-31",
          serial: "L16Q9",
        });
      }
    }
  });

  it("reads a GS1 Digital Link web address", () => {
    const code = interpretCode("https://id.gs1.org/01/18906009232222/10/U3ACF024?17=290331");
    expect(code.kind).toBe("gs1");
    if (code.kind === "gs1") {
      expect(code.data).toMatchObject({
        gtin: "18906009232222",
        batch: "U3ACF024",
        expiry: "2029-03-31",
      });
    }
  });

  it("rejects a Digital Link with a wrong barcode number", () => {
    expect(interpretCode("https://id.gs1.org/01/18906009232223/10/X").kind).toBe("unknown");
  });
});

describe("stockFormFromCode", () => {
  it("fills the barcode and an empty name, but keeps a typed name", () => {
    const code = interpretCode(ACECLOMOL_QR);
    expect(stockFormFromCode(EMPTY_STOCK_FORM, code)).toMatchObject({
      gtin: "08908011059418",
      productName: "ACECLOMOL TABLTES",
      source: "scan",
    });
    const typed = { ...EMPTY_STOCK_FORM, productName: "Aceclomol tablets" };
    expect(stockFormFromCode(typed, code)?.productName).toBe("Aceclomol tablets");
  });

  it("changes nothing for a code we can't use", () => {
    expect(stockFormFromCode(EMPTY_STOCK_FORM, interpretCode(LEVOFLOXACIN_QR))).toBeNull();
  });
});

describe("bestCode", () => {
  it("prefers the square code's full details over a plain barcode", () => {
    const code = bestCode([RBCARE_EAN, "(01)18906009232222(17)290331(10)U3ACF024"]);
    expect(code?.kind).toBe("gs1");
  });

  it("prefers a barcode number over a private code", () => {
    expect(bestCode([LEVOFLOXACIN_QR, RBCARE_EAN])?.kind).toBe("gtin");
    expect(bestCode([LEVOFLOXACIN_QR])?.kind).toBe("unknown");
    expect(bestCode([])).toBeNull();
  });
});
