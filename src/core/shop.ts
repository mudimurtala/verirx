/**
 * Shop details and how we validate them. Pure: zod only, no infrastructure.
 * The same rules are enforced again in firestore.rules, because the browser
 * can never be trusted on its own.
 */

import { z } from "zod";

export const SHOP_TYPES = ["pharmacy", "ppmv", "hospital"] as const;
export type ShopType = (typeof SHOP_TYPES)[number];

export const SHOP_TYPE_LABELS: Record<ShopType, string> = {
  pharmacy: "Community pharmacy",
  ppmv: "Patent medicine store (PPMV)",
  hospital: "Hospital or clinic pharmacy",
};

export const LANGUAGES = ["en", "yo", "ha"] as const;
export type Language = (typeof LANGUAGES)[number];

export const NIGERIAN_STATES = [
  "Abia",
  "Adamawa",
  "Akwa Ibom",
  "Anambra",
  "Bauchi",
  "Bayelsa",
  "Benue",
  "Borno",
  "Cross River",
  "Delta",
  "Ebonyi",
  "Edo",
  "Ekiti",
  "Enugu",
  "FCT",
  "Gombe",
  "Imo",
  "Jigawa",
  "Kaduna",
  "Kano",
  "Katsina",
  "Kebbi",
  "Kogi",
  "Kwara",
  "Lagos",
  "Nasarawa",
  "Niger",
  "Ogun",
  "Ondo",
  "Osun",
  "Oyo",
  "Plateau",
  "Rivers",
  "Sokoto",
  "Taraba",
  "Yobe",
  "Zamfara",
] as const;

/**
 * Turns a Nigerian mobile number into international form, or null.
 * "0814 094 3947", "+234 814 094 3947" and "2348140943947" all become
 * "+2348140943947".
 */
export function normalizeNigerianPhone(raw: string): string | null {
  const digits = raw.replace(/[^\d+]/g, "");
  let national: string;
  if (digits.startsWith("+234")) national = digits.slice(4);
  else if (digits.startsWith("234")) national = digits.slice(3);
  else if (digits.startsWith("0")) national = digits.slice(1);
  else national = digits;
  if (!/^[789][01]\d{8}$/.test(national)) return null;
  return `+234${national}`;
}

const trimmed = (min: number, max: number, label: string, emptyMessage: string) =>
  z
    .string()
    .trim()
    .min(1, emptyMessage)
    .min(min, `${label} is too short`)
    .max(max, `${label} is too long`);

export const shopInputSchema = z.object({
  name: trimmed(2, 80, "Shop name", "Enter your shop name"),
  type: z.enum(SHOP_TYPES, { errorMap: () => ({ message: "Choose the type of shop" }) }),
  licenceNo: z
    .string()
    .trim()
    .max(40, "Licence number is too long")
    .refine((v) => v === "" || v.length >= 3, "Licence number is too short"),
  address: trimmed(5, 200, "Address", "Enter the street address"),
  lga: trimmed(2, 60, "Local government area", "Enter the local government area"),
  state: z.enum(NIGERIAN_STATES, { errorMap: () => ({ message: "Choose a state" }) }),
  whatsapp: z.string().transform((v, ctx) => {
    const phone = normalizeNigerianPhone(v);
    if (phone === null) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Enter a Nigerian mobile number" });
      return z.NEVER;
    }
    return phone;
  }),
  language: z.enum(LANGUAGES),
});

export type ShopInput = z.input<typeof shopInputSchema>;
export type ShopDetails = z.output<typeof shopInputSchema>;
