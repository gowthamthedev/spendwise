import { describe, it, expect } from "vitest";
import {
  getMonthDateRange,
  getYearDateRange,
  getMonthName,
  getMonthShortName,
  toISODateString,
} from "@/lib/utils/dates";

describe("Date Utilities", () => {
  it("computes accurate UTC month boundaries for 30-day month", () => {
    // September 2026 has 30 days
    const { startDate, endDate } = getMonthDateRange(2026, 9);
    expect(startDate.toISOString()).toBe("2026-09-01T00:00:00.000Z");
    expect(endDate.toISOString()).toBe("2026-09-30T23:59:59.999Z");
  });

  it("computes accurate UTC month boundaries for 31-day month", () => {
    // October 2026 has 31 days
    const { startDate, endDate } = getMonthDateRange(2026, 10);
    expect(startDate.toISOString()).toBe("2026-10-01T00:00:00.000Z");
    expect(endDate.toISOString()).toBe("2026-10-31T23:59:59.999Z");
  });

  it("computes accurate UTC month boundaries for February", () => {
    // 2026 is not a leap year, 28 days
    const { startDate, endDate } = getMonthDateRange(2026, 2);
    expect(startDate.toISOString()).toBe("2026-02-01T00:00:00.000Z");
    expect(endDate.toISOString()).toBe("2026-02-28T23:59:59.999Z");
  });

  it("computes year date ranges accurately", () => {
    const { startDate, endDate } = getYearDateRange(2026);
    expect(startDate.toISOString()).toBe("2026-01-01T00:00:00.000Z");
    expect(endDate.toISOString()).toBe("2026-12-31T23:59:59.999Z");
  });

  it("returns human readable month names", () => {
    expect(getMonthName(11)).toBe("November");
    expect(getMonthShortName(11)).toBe("Nov");
  });

  it("formats date to ISO date string without time", () => {
    const d = new Date(Date.UTC(2026, 10, 11));
    expect(toISODateString(d)).toBe("2026-11-11");
  });
});
