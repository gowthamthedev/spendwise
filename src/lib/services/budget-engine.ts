import { prisma } from "@/lib/db/prisma";
import { NotificationThreshold, Prisma } from "@prisma/client";
import { formatCurrency } from "@/lib/utils/currency";
import { getMonthName } from "@/lib/utils/dates";

export interface ThresholdEvaluation {
  ratio: number;
  percentage: number;
  threshold: NotificationThreshold | null;
}

/**
 * Pure evaluation function for budget thresholds.
 * Threshold rules:
 * - Exactly 80% or greater and < 100% -> APPROACHING_80
 * - Exactly 100% or greater -> EXCEEDED_100
 * - Less than 80% -> null
 */
export function evaluateBudgetThreshold(
  spentInput: number | string | Prisma.Decimal,
  limitInput: number | string | Prisma.Decimal
): ThresholdEvaluation {
  const spent =
    typeof spentInput === "number"
      ? spentInput
      : typeof spentInput === "string"
      ? parseFloat(spentInput)
      : Number(spentInput.toString());

  const limit =
    typeof limitInput === "number"
      ? limitInput
      : typeof limitInput === "string"
      ? parseFloat(limitInput)
      : Number(limitInput.toString());

  if (isNaN(limit) || limit <= 0 || isNaN(spent) || spent <= 0) {
    return { ratio: 0, percentage: 0, threshold: null };
  }

  const ratio = spent / limit;
  const percentage = Math.round(ratio * 10000) / 100; // 2 decimal places precision

  let threshold: NotificationThreshold | null = null;
  if (percentage >= 100) {
    threshold = NotificationThreshold.EXCEEDED_100;
  } else if (percentage >= 80) {
    threshold = NotificationThreshold.APPROACHING_80;
  }

  return { ratio, percentage, threshold };
}

/**
 * Evaluates budgets for a given user, month, year, and optional categoryId.
 * Creates notifications for thresholds crossed, skipping duplicates.
 */
export async function evaluateAndTriggerBudgetNotifications(
  userId: string,
  month: number,
  year: number,
  categoryId?: string | null
): Promise<void> {
  // Compute start and end of target month
  const startDate = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
  const endDate = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

  // Find relevant budgets:
  // 1. Category-specific budget (if categoryId is provided)
  // 2. Overall monthly budget (where categoryId is null)
  const budgetConditions: Prisma.BudgetWhereInput[] = [
    { userId, month, year, categoryId: null },
  ];

  if (categoryId) {
    budgetConditions.push({ userId, month, year, categoryId });
  }

  const budgets = await prisma.budget.findMany({
    where: {
      OR: budgetConditions,
    },
    include: {
      category: true,
    },
  });

  if (budgets.length === 0) return;

  // Evaluate each budget
  for (const budget of budgets) {
    let spentDecimal = new Prisma.Decimal(0);

    if (budget.categoryId) {
      // Sum expenses for this specific category in the month
      const agg = await prisma.transaction.aggregate({
        where: {
          userId,
          categoryId: budget.categoryId,
          type: "EXPENSE",
          date: {
            gte: startDate,
            lte: endDate,
          },
        },
        _sum: {
          amount: true,
        },
      });
      spentDecimal = agg._sum.amount ?? new Prisma.Decimal(0);
    } else {
      // Sum all expenses for overall budget
      const agg = await prisma.transaction.aggregate({
        where: {
          userId,
          type: "EXPENSE",
          date: {
            gte: startDate,
            lte: endDate,
          },
        },
        _sum: {
          amount: true,
        },
      });
      spentDecimal = agg._sum.amount ?? new Prisma.Decimal(0);
    }

    const { percentage, threshold } = evaluateBudgetThreshold(
      spentDecimal,
      budget.amount
    );

    if (!threshold) continue;

    const budgetLabel = budget.category
      ? budget.category.name
      : "Overall Monthly";

    // Format notification message
    const formattedSpent = formatCurrency(spentDecimal);
    const formattedLimit = formatCurrency(budget.amount);
    const monthName = getMonthName(month);

    let message = "";
    if (threshold === NotificationThreshold.APPROACHING_80) {
      message = `${budgetLabel} spending has reached ${percentage}% of your ${monthName} budget (${formattedSpent} of ${formattedLimit}).`;
    } else {
      message = `${budgetLabel} spending has exceeded your ${monthName} budget (${formattedSpent} of ${formattedLimit})!`;
    }

    // Check if notification already exists for this exact (userId, budgetId, threshold, month, year)
    const existing = await prisma.notification.findUnique({
      where: {
        userId_budgetId_threshold_month_year: {
          userId,
          budgetId: budget.id,
          threshold,
          month,
          year,
        },
      },
    });

    if (!existing) {
      await prisma.notification.create({
        data: {
          userId,
          budgetId: budget.id,
          threshold,
          month,
          year,
          message,
          isRead: false,
        },
      });
    }
  }
}
