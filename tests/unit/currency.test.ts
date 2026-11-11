import { describe, it, expect } from "vitest";
import { formatCurrency, formatNumberIndian, APP_CONFIG } from "@/lib/utils/currency";
import { Prisma } from "@prisma/client";

describe("Currency Utilities", () => {
  it("has default configuration for INR", () => {
    expect(APP_CONFIG.currencyCode).toBe("INR");
    expect(APP_CONFIG.currencySymbol).toBe("₹");
    expect(APP_CONFIG.locale).toBe("en-IN");
  });

  it("formats integer numbers to Indian Rupee currency correctly", () => {
    const formatted = formatCurrency(150000);
    // en-IN currency formatting for 150000 is ₹1,50,000.00
    expect(formatted).toContain("1,50,000");
    expect(formatted).toContain("₹");
  });

  it("formats Prisma Decimal types accurately", () => {
    const decimal = new Prisma.Decimal("25450.75");
    const formatted = formatCurrency(decimal);
    expect(formatted).toContain("25,450.75");
  });

  it("handles null and undefined gracefully", () => {
    expect(formatCurrency(null)).toContain("0.00");
    expect(formatCurrency(undefined)).toContain("0.00");
  });

  it("formats raw numbers without currency symbol in Indian numbering format", () => {
    expect(formatNumberIndian(1000000)).toBe("10,00,000");
    expect(formatNumberIndian(5000)).toBe("5,000");
  });
});
