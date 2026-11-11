import { Prisma } from "@prisma/client";

export const APP_CONFIG = {
  currencyCode: process.env.NEXT_PUBLIC_CURRENCY_CODE || "INR",
  currencySymbol: process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || "₹",
  locale: "en-IN",
} as const;

/**
 * Format a number, Decimal, or numeric string as Indian Rupees (₹)
 * Example: 150000 -> "₹1,50,000.00"
 */
export function formatCurrency(
  value: number | string | Prisma.Decimal | null | undefined,
  includeDecimals: boolean = true
): string {
  if (value === null || value === undefined) {
    return `${APP_CONFIG.currencySymbol}0.00`;
  }

  const numericValue =
    typeof value === "number"
      ? value
      : typeof value === "string"
      ? parseFloat(value)
      : Number(value.toString());

  if (isNaN(numericValue)) {
    return `${APP_CONFIG.currencySymbol}0.00`;
  }

  const formatter = new Intl.NumberFormat(APP_CONFIG.locale, {
    style: "currency",
    currency: APP_CONFIG.currencyCode,
    minimumFractionDigits: includeDecimals ? 2 : 0,
    maximumFractionDigits: includeDecimals ? 2 : 0,
  });

  return formatter.format(numericValue);
}

/**
 * Format raw number with Indian numbering separators (without currency symbol)
 * Example: 1500000 -> "15,00,000"
 */
export function formatNumberIndian(
  value: number | string | Prisma.Decimal | null | undefined
): string {
  if (value === null || value === undefined) return "0";

  const numericValue =
    typeof value === "number"
      ? value
      : typeof value === "string"
      ? parseFloat(value)
      : Number(value.toString());

  if (isNaN(numericValue)) return "0";

  return new Intl.NumberFormat(APP_CONFIG.locale).format(numericValue);
}
