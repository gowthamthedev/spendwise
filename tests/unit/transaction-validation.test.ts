import { describe, it, expect } from "vitest";
import { transactionSchema } from "@/lib/validations/transaction.schema";
import { TransactionType } from "@prisma/client";

describe("Transaction Validation Schema", () => {
  it("validates standard expense input", () => {
    const valid = {
      amount: "1450.50",
      type: TransactionType.EXPENSE,
      date: "2026-11-10",
      categoryId: "cat_12345",
      note: "Weekly Groceries",
    };
    const res = transactionSchema.safeParse(valid);
    expect(res.success).toBe(true);
  });

  it("rejects zero or negative amounts", () => {
    const zeroAmount = {
      amount: "0.00",
      type: TransactionType.EXPENSE,
      date: "2026-11-10",
      categoryId: "cat_12345",
    };
    expect(transactionSchema.safeParse(zeroAmount).success).toBe(false);

    const negativeAmount = {
      amount: "-50.00",
      type: TransactionType.EXPENSE,
      date: "2026-11-10",
      categoryId: "cat_12345",
    };
    expect(transactionSchema.safeParse(negativeAmount).success).toBe(false);
  });

  it("rejects amounts with more than two decimal places", () => {
    const invalidDecimals = {
      amount: "99.999",
      type: TransactionType.EXPENSE,
      date: "2026-11-10",
      categoryId: "cat_12345",
    };
    expect(transactionSchema.safeParse(invalidDecimals).success).toBe(false);
  });

  it("rejects invalid date format", () => {
    const invalidDate = {
      amount: "100.00",
      type: TransactionType.INCOME,
      date: "10/11/2026", // Not YYYY-MM-DD
      categoryId: "cat_12345",
    };
    expect(transactionSchema.safeParse(invalidDate).success).toBe(false);
  });
});
