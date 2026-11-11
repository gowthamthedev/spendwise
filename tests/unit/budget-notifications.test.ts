import { describe, it, expect } from "vitest";
import { evaluateBudgetThreshold } from "@/lib/services/budget-engine";
import { NotificationThreshold, Prisma } from "@prisma/client";

describe("Milestone 4 - Budget Notification & Threshold Engine", () => {
  const budgetLimit = new Prisma.Decimal("5000.00");

  it("evaluates safe spending below 80% without threshold alert", () => {
    // 3,500 of 5,000 = 70%
    const result = evaluateBudgetThreshold(new Prisma.Decimal("3500.00"), budgetLimit);
    expect(result.threshold).toBeNull();
    expect(result.percentage).toBe(70);
  });

  it("detects exact 80.00% boundary as APPROACHING_80", () => {
    // 4,000 of 5,000 = 80%
    const result = evaluateBudgetThreshold(new Prisma.Decimal("4000.00"), budgetLimit);
    expect(result.threshold).toBe(NotificationThreshold.APPROACHING_80);
    expect(result.percentage).toBe(80);
  });

  it("detects exact 100.00% boundary as EXCEEDED_100", () => {
    // 5,000 of 5,000 = 100%
    const result = evaluateBudgetThreshold(new Prisma.Decimal("5000.00"), budgetLimit);
    expect(result.threshold).toBe(NotificationThreshold.EXCEEDED_100);
    expect(result.percentage).toBe(100);
  });

  it("flags spending over 100% (e.g. 110%) as EXCEEDED_100", () => {
    // 5,500 of 5,000 = 110%
    const result = evaluateBudgetThreshold(new Prisma.Decimal("5500.00"), budgetLimit);
    expect(result.threshold).toBe(NotificationThreshold.EXCEEDED_100);
    expect(result.percentage).toBe(110);
  });

  it("evaluates string input amounts with Decimal precision", () => {
    const result = evaluateBudgetThreshold("4250.50", "5000.00");
    expect(result.threshold).toBe(NotificationThreshold.APPROACHING_80);
    expect(result.percentage).toBe(85.01);
  });
});
