/**
 * Date helpers. Every date in VeriRx is stored as an ISO "YYYY-MM-DD" string.
 * Packs only print month and year far more often than a full date, so a
 * month-only expiry means the last day of that month.
 */

export type IsoDate = string;

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

export function lastDayOfMonth(year: number, month: number): number {
  // Day 0 of the next month is the last day of this month.
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function toIsoDate(year: number, month: number, day: number): IsoDate | null {
  if (month < 1 || month > 12 || day < 1 || day > lastDayOfMonth(year, month)) return null;
  return `${year}-${pad(month)}-${pad(day)}`;
}

function expandYear(twoDigit: number): number {
  // Medicines in circulation are made from about 2000 onwards,
  // so a two digit year always means 20YY.
  return 2000 + twoDigit;
}

/**
 * GS1 dates are YYMMDD. A day of "00" means the end of that month.
 * Example: "290300" becomes "2029-03-31".
 */
export function parseGs1Date(value: string): IsoDate | null {
  const m = /^(\d{2})(\d{2})(\d{2})$/.exec(value);
  if (!m) return null;
  const year = expandYear(Number(m[1]));
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (day === 0) return toIsoDate(year, month, lastDayOfMonth(year, month));
  return toIsoDate(year, month, day);
}

const MONTHS: Record<string, number> = {
  JAN: 1,
  FEB: 2,
  MAR: 3,
  APR: 4,
  MAY: 5,
  JUN: 6,
  JUL: 7,
  AUG: 8,
  SEP: 9,
  SEPT: 9,
  OCT: 10,
  NOV: 11,
  DEC: 12,
};

const FULL_MONTHS = [
  "JANUARY",
  "FEBRUARY",
  "MARCH",
  "APRIL",
  "MAY",
  "JUNE",
  "JULY",
  "AUGUST",
  "SEPTEMBER",
  "OCTOBER",
  "NOVEMBER",
  "DECEMBER",
];

/** "FEB", "SEPT" or "FEBRUARY" to 2. Undefined for anything else. */
function monthFromName(word: string): number | undefined {
  const short = MONTHS[word];
  if (short !== undefined) return short;
  const index = FULL_MONTHS.indexOf(word);
  return index === -1 ? undefined : index + 1;
}

/**
 * Reads dates as printed on Nigerian packs. Day comes before month.
 * Supported shapes:
 *   "03/2029", "3/29", "03-2029"         month and year (end of month)
 *   "17-8-29", "17/08/2029", "17.08.29"  day, month, year
 *   "MAR 2029", "Mar-29", "FEB - 2029"   month name (short or full) and year
 *   "2029-03", "2029-03-17"              ISO style
 *   "1028", "102028", "17082029"         digits only, for phone number pads:
 *                                        MMYY, MMYYYY (or DDMMYY), DDMMYYYY
 * Returns null when the text isn't a date we can read with confidence.
 */
export function parsePrintedDate(raw: string): IsoDate | null {
  // Packs often space out the separator ("FEB - 2029", "03 / 2029").
  const text = raw
    .trim()
    .toUpperCase()
    .replace(/\s+/g, " ")
    .replace(/ ?([-/.]) ?/g, "$1");

  if (/^\d{4,8}$/.test(text)) return parseDigitsOnly(text);

  let m = /^(\d{4})[-/.](\d{1,2})(?:[-/.](\d{1,2}))?$/.exec(text);
  if (m) {
    const year = Number(m[1]);
    const month = Number(m[2]);
    if (m[3] === undefined) return toIsoDate(year, month, lastDayOfMonth(year, month));
    return toIsoDate(year, month, Number(m[3]));
  }

  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})$/.exec(text);
  if (m) {
    const yearPart = m[3] ?? "";
    const year = yearPart.length === 2 ? expandYear(Number(yearPart)) : Number(yearPart);
    return toIsoDate(year, Number(m[2]), Number(m[1]));
  }

  m = /^(\d{1,2})[-/.](\d{2}|\d{4})$/.exec(text);
  if (m) {
    const yearPart = m[2] ?? "";
    const year = yearPart.length === 2 ? expandYear(Number(yearPart)) : Number(yearPart);
    const month = Number(m[1]);
    if (month < 1 || month > 12) return null;
    return toIsoDate(year, month, lastDayOfMonth(year, month));
  }

  m = /^([A-Z]{3,9})[ \-/.]?(\d{2}|\d{4})$/.exec(text);
  if (m) {
    const month = monthFromName(m[1] ?? "");
    if (month === undefined) return null;
    const yearPart = m[2] ?? "";
    const year = yearPart.length === 2 ? expandYear(Number(yearPart)) : Number(yearPart);
    return toIsoDate(year, month, lastDayOfMonth(year, month));
  }

  return null;
}

/**
 * Dates typed without separators, as people do on a number pad.
 * 6 digits read as MMYYYY when that makes a month and a year in the 2000s
 * ("102028" is October 2028), otherwise as DDMMYY ("170829" is 17 Aug 2029).
 */
function parseDigitsOnly(digits: string): IsoDate | null {
  const n = (from: number, to: number) => Number(digits.slice(from, to));
  const monthOnly = (year: number, month: number) =>
    month >= 1 && month <= 12 ? toIsoDate(year, month, lastDayOfMonth(year, month)) : null;

  switch (digits.length) {
    case 4:
      return monthOnly(expandYear(n(2, 4)), n(0, 2));
    case 6: {
      const year = n(2, 6);
      if (year >= 2000 && year <= 2099) {
        const asMonthYear = monthOnly(year, n(0, 2));
        if (asMonthYear) return asMonthYear;
      }
      return toIsoDate(expandYear(n(4, 6)), n(2, 4), n(0, 2));
    }
    case 8:
      return toIsoDate(n(4, 8), n(2, 4), n(0, 2));
    default:
      return null;
  }
}

/** True if the pack has expired on the given day (defaults to today, UTC). */
export function isExpired(
  expiry: IsoDate,
  today: IsoDate = new Date().toISOString().slice(0, 10),
): boolean {
  return expiry < today;
}
