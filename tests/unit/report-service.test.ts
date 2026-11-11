import { describe, it, expect } from "vitest";
import {
  calculateSavingsRate,
  computeCategoryPercentages,
} from "@/lib/services/report-service";

describe("Milestone 5 - Financial Reports Calculation Engine", () => {
  describe("calculateSavingsRate", () => {
    it("computes positive savings rate accurately", () => {
      // Income: 1,00,000, Expenses: 60,000 -> Net: 40,000 -> 40.00%
      expect(calculateSavingsRate(100000, 60000)).toBe(40);
    });

    it("computes zero savings rate when expenses equal income", () => {
      expect(calculateSavingsRate(75000, 75000)).toBe(0);
    });

    it("computes negative savings rate when in deficit", () => {
      // Income: 50,000, Expenses: 75,000 -> Net: -25,000 -> -50.00%
      expect(calculateSavingsRate(50000, 75000)).toBe(-50);
    });

    it("handles zero income gracefully without division by zero", () => {
      expect(calculateSavingsRate(0, 15000)).toBe(0);
    });
  });

  describe("computeCategoryPercentages", () => {
    it("distributes percentage shares accurately across categories", () => {
      const categories = [
        { categoryId: "1", name: "Food", color: "#F97316", total: 4000 },
        { categoryId: "2", name: "Rent", color: "#EF4444", total: 6000 },
      ];
      const grandTotal = 10000;
      const res = computeCategoryPercentages(categories, grandTotal);

      expect(res[0].percentage).toBe(40);
      expect(res[1].percentage).toBe(60);
    });

    it("returns zero percentage for empty grand totals", () => {
      const categories = [
        { categoryId: "1", name: "Food", color: "#F97316", total: 0 },
      ];
      const res = computeCategoryPercentages(categories, 0);
      expect(res[0].percentage).toBe(0);
    });
  });
});
