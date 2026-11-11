import { describe, it, expect } from "vitest";
import { evaluateBudgetThreshold } from "@/lib/services/budget-engine";
import { NotificationThreshold, Prisma } from "@prisma/client";

describe("Budget Threshold Evaluation Engine", () => {
  const limit = new Prisma.Decimal("10000.00");

  it("returns null threshold when spending is under 80%", () => {
    // 7,999 is 79.99%
    const res = evaluateBudgetThreshold(new Prisma.Decimal("7999.00"), limit);
    expect(res.threshold).toBeNull();
    expect(res.percentage).toBe(79.99);
  });

  it("triggers APPROACHING_80 when spending reaches exactly 80.00%", () => {
    // 8,000 is 80.00%
    const res = evaluateBudgetThreshold(new Prisma.Decimal("8000.00"), limit);
    expect(res.threshold).toBe(NotificationThreshold.APPROACHING_80);
    expect(res.percentage).toBe(80.0);
  });

  it("maintains APPROACHING_80 at 99.99%", () => {
    // 9,999 is 99.99%
    const res = evaluateBudgetThreshold(new Prisma.Decimal("9999.00"), limit);
    expect(res.threshold).toBe(NotificationThreshold.APPROACHING_80);
    expect(res.percentage).toBe(99.99);
  });

  it("triggers EXCEEDED_100 when spending reaches exactly 100.00%", () => {
    // 10,000 is 100.00%
    const res = evaluateBudgetThreshold(new Prisma.Decimal("10000.00"), limit);
    expect(res.threshold).toBe(NotificationThreshold.EXCEEDED_100);
    expect(res.percentage).toBe(100.0);
  });

  it("maintains EXCEEDED_100 when spending exceeds 100% (e.g. 120%)", () => {
    // 12,000 is 120.00%
    const res = evaluateBudgetThreshold(new Prisma.Decimal("12000.00"), limit);
    expect(res.threshold).toBe(NotificationThreshold.EXCEEDED_100);
    expect(res.percentage).toBe(120.0);
  });

  it("handles zero or empty spending gracefully", () => {
    const res = evaluateBudgetThreshold(new Prisma.Decimal("0.00"), limit);
    expect(res.threshold).toBeNull();
    expect(res.percentage).toBe(0);
  });

  it("handles non-positive budget limits without crashing", () => {
    const res = evaluateBudgetThreshold(new Prisma.Decimal("500.00"), new Prisma.Decimal("0.00"));
    expect(res.threshold).toBeNull();
    expect(res.percentage).toBe(0);
  });
});
