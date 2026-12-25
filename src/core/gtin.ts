/**
 * GTIN helpers (GS1 Global Trade Item Number).
 *
 * A GTIN can be 8, 12, 13 or 14 digits. The last digit is a check digit
 * computed from the others. We store every GTIN as 14 digits (padded with
 * leading zeros) so the same product always has one key.
 */

const GTIN_LENGTHS = new Set([8, 12, 13, 14]);

/** Computes the GS1 check digit for the digits before it. */
export function gtinCheckDigit(digitsWithoutCheck: string): number {
  if (!/^\d+$/.test(digitsWithoutCheck)) {
    throw new Error("GTIN body must contain digits only");
  }
  let sum = 0;
  // Weights alternate 3, 1, 3, 1 ... starting from the rightmost digit.
  for (let i = 0; i < digitsWithoutCheck.length; i++) {
    const digit = Number(digitsWithoutCheck[digitsWithoutCheck.length - 1 - i]);
    sum += digit * (i % 2 === 0 ? 3 : 1);
  }
  return (10 - (sum % 10)) % 10;
}

/** True when the value is 8, 12, 13 or 14 digits with a correct check digit. */
export function isValidGtin(value: string): boolean {
  const digits = value.trim();
  if (!/^\d+$/.test(digits) || !GTIN_LENGTHS.has(digits.length)) return false;
  const body = digits.slice(0, -1);
  const check = Number(digits.slice(-1));
  return gtinCheckDigit(body) === check;
}

/**
 * Returns the GTIN as 14 digits, or null if it isn't a valid GTIN.
 * Example: "8906009232225" becomes "08906009232225".
 */
export function normalizeGtin(value: string): string | null {
  const digits = value.replace(/\s+/g, "");
  if (!isValidGtin(digits)) return null;
  return digits.padStart(14, "0");
}

/**
 * The same trade item at different packaging levels shares its company
 * prefix and item reference but has a different first digit (the packaging
 * indicator) and check digit. This returns the part that identifies the
 * product itself, so a carton code and a pack code can be compared.
 */
export function gtinItemKey(gtin14: string): string {
  return gtin14.slice(1, 13);
}
