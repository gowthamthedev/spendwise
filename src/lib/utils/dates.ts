/**
 * Date utility helpers to safely compute month boundaries and labels
 * without timezone drift.
 */

export function getMonthDateRange(year: number, month: number) {
  // month is 1-indexed (1 = January, 12 = December)
  // Start of month at UTC midnight
  const startDate = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
  // End of month at UTC 23:59:59.999
  const endDate = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

  return { startDate, endDate };
}

export function getYearDateRange(year: number) {
  const startDate = new Date(Date.UTC(year, 0, 1, 0, 0, 0, 0));
  const endDate = new Date(Date.UTC(year, 11, 31, 23, 59, 59, 999));
  return { startDate, endDate };
}

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export const MONTH_SHORT_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export function getMonthName(month: number): string {
  return MONTH_NAMES[month - 1] ?? "";
}

export function getMonthShortName(month: number): string {
  return MONTH_SHORT_NAMES[month - 1] ?? "";
}

export function formatDateIndian(dateInput: Date | string): string {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (isNaN(d.getTime())) return "";

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function toISODateString(d: Date): string {
  return d.toISOString().split("T")[0];
}
