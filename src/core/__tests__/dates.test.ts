import { describe, expect, it } from "vitest";
import { parsePrintedDate } from "../index";

// Shapes seen on real packs (Aceclomol prints "FEB - 2029" and "MAR - 2026").
describe("parsePrintedDate with spaced separators and full month names", () => {
  it("reads month names with a spaced dash", () => {
    expect(parsePrintedDate("FEB - 2029")).toBe("2029-02-28");
    expect(parsePrintedDate("MAR - 2026")).toBe("2026-03-31");
    expect(parsePrintedDate("sept-28")).toBe("2028-09-30");
  });

  it("reads full month names", () => {
    expect(parsePrintedDate("February 2028")).toBe("2028-02-29");
    expect(parsePrintedDate("OCTOBER-2028")).toBe("2028-10-31");
  });

  it("reads numbers with spaced separators", () => {
    expect(parsePrintedDate("03 / 2029")).toBe("2029-03-31");
    expect(parsePrintedDate("17 - 08 - 29")).toBe("2029-08-17");
  });

  it("still refuses things that aren't dates", () => {
    expect(parsePrintedDate("FEBRUARYS 2029")).toBeNull();
    expect(parsePrintedDate("BATCH 2029")).toBeNull();
    expect(parsePrintedDate("13/2029")).toBeNull();
  });
});

// Typed on a phone number pad, with no slash (seen in the first phone test).
describe("parsePrintedDate with digits only", () => {
  it("reads month and year", () => {
    expect(parsePrintedDate("102028")).toBe("2028-10-31");
    expect(parsePrintedDate("1028")).toBe("2028-10-31");
    expect(parsePrintedDate("022029")).toBe("2029-02-28");
  });

  it("reads day, month and year", () => {
    expect(parsePrintedDate("17082029")).toBe("2029-08-17");
    expect(parsePrintedDate("170829")).toBe("2029-08-17");
    expect(parsePrintedDate("120429")).toBe("2029-04-12");
  });

  it("refuses digits that can't be a date", () => {
    expect(parsePrintedDate("2029")).toBeNull();
    expect(parsePrintedDate("132028")).toBeNull();
    expect(parsePrintedDate("31022029")).toBeNull();
    expect(parsePrintedDate("12345")).toBeNull();
  });
});
