import type { AuthLocale } from "@/lib/auth/types";

/** Locale-aware whole-rupee display of a minor-unit amount. Figures are stored records, not bank settlements. */
export function formatLkrMinor(amountMinor: number, locale: AuthLocale): string {
  const major = amountMinor / 100;
  try {
    return new Intl.NumberFormat(
      locale === "si" ? "si-LK" : locale === "ta" ? "ta-LK" : "en-LK",
      {
        style: "currency",
        currency: "LKR",
        maximumFractionDigits: 0,
      },
    ).format(major);
  } catch {
    return `LKR ${major.toLocaleString()}`;
  }
}
