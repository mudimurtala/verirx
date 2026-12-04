import { describe, expect, it } from "vitest";
import { normalizeNigerianPhone, shopInputSchema, type ShopInput } from "../shop";

const valid: ShopInput = {
  name: "Ade Pharmacy",
  type: "pharmacy",
  licenceNo: "",
  address: "12 Taiwo Road",
  lga: "Ilorin West",
  state: "Kwara",
  whatsapp: "0814 094 3947",
  language: "en",
};

describe("Nigerian phone numbers", () => {
  it("accepts common ways of writing a number", () => {
    expect(normalizeNigerianPhone("08140943947")).toBe("+2348140943947");
    expect(normalizeNigerianPhone("+234 814 094 3947")).toBe("+2348140943947");
    expect(normalizeNigerianPhone("2348140943947")).toBe("+2348140943947");
    expect(normalizeNigerianPhone("0703-123-4567")).toBe("+2347031234567");
  });

  it("rejects numbers that aren't Nigerian mobiles", () => {
    expect(normalizeNigerianPhone("08140943")).toBeNull();
    expect(normalizeNigerianPhone("01234567890")).toBeNull(); // landline style
    expect(normalizeNigerianPhone("+15551901128")).toBeNull();
  });
});

describe("shop details", () => {
  it("accepts a complete shop and normalises the phone", () => {
    const r = shopInputSchema.safeParse(valid);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.whatsapp).toBe("+2348140943947");
      expect(r.data.name).toBe("Ade Pharmacy");
    }
  });

  it("trims spaces", () => {
    const r = shopInputSchema.safeParse({ ...valid, name: "  Ade Pharmacy  " });
    expect(r.success && r.data.name).toBe("Ade Pharmacy");
  });

  it("allows an empty licence number but not a too-short one", () => {
    expect(shopInputSchema.safeParse({ ...valid, licenceNo: "" }).success).toBe(true);
    expect(shopInputSchema.safeParse({ ...valid, licenceNo: "PCN/2026/1234" }).success).toBe(true);
    expect(shopInputSchema.safeParse({ ...valid, licenceNo: "AB" }).success).toBe(false);
  });

  it("asks for missing fields in plain words", () => {
    const r = shopInputSchema.safeParse({ ...valid, name: "   " });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0]?.message).toBe("Enter your shop name");
  });

  it("rejects unknown shop types and states", () => {
    expect(shopInputSchema.safeParse({ ...valid, type: "supermarket" }).success).toBe(false);
    expect(shopInputSchema.safeParse({ ...valid, state: "Kwara State" }).success).toBe(false);
  });

  it("rejects a bad phone with a clear message", () => {
    const r = shopInputSchema.safeParse({ ...valid, whatsapp: "12345" });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0]?.message).toBe("Enter a Nigerian mobile number");
  });
});
