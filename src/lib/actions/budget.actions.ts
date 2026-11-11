"use server";

import { prisma } from "@/lib/db/prisma";
import { getSessionUser } from "@/lib/auth/session";
import { budgetSchema, updateBudgetSchema, BudgetInput, UpdateBudgetInput } from "@/lib/validations/budget.schema";
import { evaluateAndTriggerBudgetNotifications, evaluateBudgetThreshold } from "@/lib/services/budget-engine";
import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";

export interface BudgetActionResult {
  success: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  data?: any;
}

export async function getBudgetsAction(month: number, year: number) {
  const user = await getSessionUser();
  if (!user) throw new Error("Unauthorized");

  const startDate = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
  const endDate = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

  // 1. Fetch budgets for this user, month, year
  const budgets = await prisma.budget.findMany({
    where: {
      userId: user.id,
      month,
      year,
    },
    include: {
      category: true,
    },
  });

  // 2. Fetch all expenses for this month to compute category spent totals
  const expenseTransactions = await prisma.transaction.findMany({
    where: {
      userId: user.id,
      type: "EXPENSE",
      date: {
        gte: startDate,
        lte: endDate,
      },
    },
    select: {
      amount: true,
      categoryId: true,
    },
  });

  // Group spent by categoryId
  const spentByCategory = new Map<string, Prisma.Decimal>();
  let totalSpentOverall = new Prisma.Decimal(0);

  for (const tx of expenseTransactions) {
    totalSpentOverall = totalSpentOverall.plus(tx.amount);
    const existing = spentByCategory.get(tx.categoryId) ?? new Prisma.Decimal(0);
    spentByCategory.set(tx.categoryId, existing.plus(tx.amount));
  }

  // Separate overall budget and category budgets
  let overallBudgetItem: any = null;
  const categoryBudgetItems: any[] = [];

  for (const b of budgets) {
    if (!b.categoryId) {
      const evaluation = evaluateBudgetThreshold(totalSpentOverall, b.amount);
      overallBudgetItem = {
        ...b,
        amount: b.amount.toString(),
        spent: totalSpentOverall.toString(),
        remaining: b.amount.minus(totalSpentOverall).toString(),
        percentage: evaluation.percentage,
        threshold: evaluation.threshold,
      };
    } else {
      const spent = spentByCategory.get(b.categoryId) ?? new Prisma.Decimal(0);
      const evaluation = evaluateBudgetThreshold(spent, b.amount);
      categoryBudgetItems.push({
        ...b,
        amount: b.amount.toString(),
        spent: spent.toString(),
        remaining: b.amount.minus(spent).toString(),
        percentage: evaluation.percentage,
        threshold: evaluation.threshold,
      });
    }
  }

  return {
    month,
    year,
    overallBudget: overallBudgetItem,
    categoryBudgets: categoryBudgetItems,
    totalExpensesThisMonth: totalSpentOverall.toString(),
  };
}

export async function setBudgetAction(input: BudgetInput): Promise<BudgetActionResult> {
  const user = await getSessionUser();
  if (!user) return { success: false, error: "Unauthorized" };

  const validation = budgetSchema.safeParse(input);
  if (!validation.success) {
    const fieldErrors: Record<string, string> = {};
    validation.error.errors.forEach((err) => {
      const field = err.path[0] as string;
      fieldErrors[field] = err.message;
    });
    return { success: false, error: "Validation failed", fieldErrors };
  }

  const { amount, month, year } = validation.data;
  let categoryId = validation.data.categoryId;
  if (!categoryId || categoryId === "OVERALL" || categoryId === "null") {
    categoryId = null;
  }

  // Check if budget exists for (userId, categoryId, month, year)
  const existing = await prisma.budget.findFirst({
    where: {
      userId: user.id,
      categoryId: categoryId ?? null,
      month,
      year,
    },
  });

  let budgetRecord;
  if (existing) {
    budgetRecord = await prisma.budget.update({
      where: { id: existing.id },
      data: {
        amount: new Prisma.Decimal(amount),
      },
    });
  } else {
    budgetRecord = await prisma.budget.create({
      data: {
        userId: user.id,
        categoryId: categoryId ?? null,
        month,
        year,
        amount: new Prisma.Decimal(amount),
      },
    });
  }

  // Immediately evaluate budget triggers
  try {
    await evaluateAndTriggerBudgetNotifications(user.id, month, year, categoryId);
  } catch (err) {
    console.error("Budget notification check error:", err);
  }

  revalidatePath("/budgets");
  revalidatePath("/dashboard");
  revalidatePath("/notifications");

  return { success: true, data: budgetRecord };
}

export async function deleteBudgetAction(id: string): Promise<BudgetActionResult> {
  const user = await getSessionUser();
  if (!user) return { success: false, error: "Unauthorized" };

  const existing = await prisma.budget.findFirst({
    where: { id, userId: user.id },
  });

  if (!existing) {
    return { success: false, error: "Budget not found" };
  }

  await prisma.budget.delete({
    where: { id },
  });

  revalidatePath("/budgets");
  revalidatePath("/dashboard");
  revalidatePath("/notifications");

  return { success: true };
}

export async function copyBudgetsFromPreviousMonthAction(
  targetMonth: number,
  targetYear: number
): Promise<BudgetActionResult> {
  const user = await getSessionUser();
  if (!user) return { success: false, error: "Unauthorized" };

  const prevMonth = targetMonth === 1 ? 12 : targetMonth - 1;
  const prevYear = targetMonth === 1 ? targetYear - 1 : targetYear;

  const previousBudgets = await prisma.budget.findMany({
    where: {
      userId: user.id,
      month: prevMonth,
      year: prevYear,
    },
  });

  if (previousBudgets.length === 0) {
    return {
      success: false,
      error: `No budget targets found in ${prevMonth}/${prevYear} to copy from.`,
    };
  }

  let copiedCount = 0;
  for (const b of previousBudgets) {
    const existing = await prisma.budget.findFirst({
      where: {
        userId: user.id,
        categoryId: b.categoryId,
        month: targetMonth,
        year: targetYear,
      },
    });

    if (!existing) {
      await prisma.budget.create({
        data: {
          userId: user.id,
          categoryId: b.categoryId,
          month: targetMonth,
          year: targetYear,
          amount: b.amount,
        },
      });
      copiedCount++;
    }
  }

  revalidatePath("/budgets");
  revalidatePath("/dashboard");

  return {
    success: true,
    data: { copiedCount },
  };
}
