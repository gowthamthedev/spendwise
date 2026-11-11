"use server";

import { prisma } from "@/lib/db/prisma";
import { getSessionUser } from "@/lib/auth/session";
import {
  transactionSchema,
  updateTransactionSchema,
  TransactionInput,
  UpdateTransactionInput,
  TransactionFilterInput,
} from "@/lib/validations/transaction.schema";
import { evaluateAndTriggerBudgetNotifications } from "@/lib/services/budget-engine";
import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";

export interface TransactionActionResult {
  success: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  data?: any;
}

export async function getTransactionsAction(filters: Partial<TransactionFilterInput> = {}) {
  const user = await getSessionUser();
  if (!user) throw new Error("Unauthorized");

  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.max(1, Math.min(100, filters.pageSize ?? 10));
  const skip = (page - 1) * pageSize;

  const where: Prisma.TransactionWhereInput = {
    userId: user.id,
  };

  // Search filter
  if (filters.search && filters.search.trim().length > 0) {
    where.note = {
      contains: filters.search.trim(),
    };
  }

  // Type filter
  if (filters.type && filters.type !== "ALL") {
    where.type = filters.type;
  }

  // Category filter
  if (filters.categoryId && filters.categoryId !== "ALL") {
    where.categoryId = filters.categoryId;
  }

  // Date range filter
  if (filters.startDate || filters.endDate) {
    where.date = {};
    if (filters.startDate) {
      where.date.gte = new Date(filters.startDate + "T00:00:00.000Z");
    }
    if (filters.endDate) {
      where.date.lte = new Date(filters.endDate + "T23:59:59.999Z");
    }
  }

  const [totalCount, transactions, incomeAgg, expenseAgg] = await Promise.all([
    prisma.transaction.count({ where }),
    prisma.transaction.findMany({
      where,
      include: {
        category: true,
      },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      skip,
      take: pageSize,
    }),
    prisma.transaction.aggregate({
      where: { ...where, type: "INCOME" },
      _sum: { amount: true },
    }),
    prisma.transaction.aggregate({
      where: { ...where, type: "EXPENSE" },
      _sum: { amount: true },
    }),
  ]);

  const totalIncome = incomeAgg._sum.amount ?? new Prisma.Decimal(0);
  const totalExpense = expenseAgg._sum.amount ?? new Prisma.Decimal(0);
  const netSavings = totalIncome.minus(totalExpense);
  const totalPages = Math.ceil(totalCount / pageSize);

  return {
    transactions: transactions.map((t) => ({
      ...t,
      amount: t.amount.toString(),
    })),
    pagination: {
      totalCount,
      totalPages,
      currentPage: page,
      pageSize,
    },
    aggregates: {
      totalIncome: totalIncome.toString(),
      totalExpense: totalExpense.toString(),
      netSavings: netSavings.toString(),
    },
  };
}

export async function createTransactionAction(
  input: TransactionInput
): Promise<TransactionActionResult> {
  const user = await getSessionUser();
  if (!user) return { success: false, error: "Unauthorized" };

  const validation = transactionSchema.safeParse(input);
  if (!validation.success) {
    const fieldErrors: Record<string, string> = {};
    validation.error.errors.forEach((err) => {
      const field = err.path[0] as string;
      fieldErrors[field] = err.message;
    });
    return { success: false, error: "Validation failed", fieldErrors };
  }

  const { amount, type, date, categoryId, note } = validation.data;

  // Verify category belongs to user
  const category = await prisma.category.findFirst({
    where: { id: categoryId, userId: user.id },
  });

  if (!category) {
    return { success: false, error: "Selected category was not found." };
  }

  const txDate = new Date(date + "T00:00:00.000Z");
  const month = txDate.getUTCMonth() + 1;
  const year = txDate.getUTCFullYear();

  const transaction = await prisma.transaction.create({
    data: {
      userId: user.id,
      categoryId,
      type,
      amount: new Prisma.Decimal(amount),
      date: txDate,
      note: note || null,
    },
  });

  // Evaluate budget triggers if expense
  if (type === "EXPENSE") {
    try {
      await evaluateAndTriggerBudgetNotifications(user.id, month, year, categoryId);
    } catch (err) {
      console.error("Budget evaluation error on create:", err);
    }
  }

  revalidatePath("/transactions");
  revalidatePath("/budgets");
  revalidatePath("/dashboard");
  revalidatePath("/reports");
  revalidatePath("/notifications");

  return { success: true, data: transaction };
}

export async function updateTransactionAction(
  input: UpdateTransactionInput
): Promise<TransactionActionResult> {
  const user = await getSessionUser();
  if (!user) return { success: false, error: "Unauthorized" };

  const validation = updateTransactionSchema.safeParse(input);
  if (!validation.success) {
    const fieldErrors: Record<string, string> = {};
    validation.error.errors.forEach((err) => {
      const field = err.path[0] as string;
      fieldErrors[field] = err.message;
    });
    return { success: false, error: "Validation failed", fieldErrors };
  }

  const { id, amount, type, date, categoryId, note } = validation.data;

  const existing = await prisma.transaction.findFirst({
    where: { id, userId: user.id },
  });

  if (!existing) {
    return { success: false, error: "Transaction not found." };
  }

  const newDate = new Date(date + "T00:00:00.000Z");

  const updated = await prisma.transaction.update({
    where: { id },
    data: {
      categoryId,
      type,
      amount: new Prisma.Decimal(amount),
      date: newDate,
      note: note || null,
    },
  });

  // Re-evaluate budgets for both old date/category and new date/category
  try {
    const oldMonth = existing.date.getUTCMonth() + 1;
    const oldYear = existing.date.getUTCFullYear();
    const newMonth = newDate.getUTCMonth() + 1;
    const newYear = newDate.getUTCFullYear();

    await evaluateAndTriggerBudgetNotifications(user.id, oldMonth, oldYear, existing.categoryId);
    if (oldMonth !== newMonth || oldYear !== newYear || existing.categoryId !== categoryId) {
      await evaluateAndTriggerBudgetNotifications(user.id, newMonth, newYear, categoryId);
    }
  } catch (err) {
    console.error("Budget evaluation error on update:", err);
  }

  revalidatePath("/transactions");
  revalidatePath("/budgets");
  revalidatePath("/dashboard");
  revalidatePath("/reports");
  revalidatePath("/notifications");

  return { success: true, data: updated };
}

export async function deleteTransactionAction(
  id: string
): Promise<TransactionActionResult> {
  const user = await getSessionUser();
  if (!user) return { success: false, error: "Unauthorized" };

  const existing = await prisma.transaction.findFirst({
    where: { id, userId: user.id },
  });

  if (!existing) {
    return { success: false, error: "Transaction not found." };
  }

  const month = existing.date.getUTCMonth() + 1;
  const year = existing.date.getUTCFullYear();
  const categoryId = existing.categoryId;

  await prisma.transaction.delete({
    where: { id },
  });

  // Re-evaluate budgets after deletion
  if (existing.type === "EXPENSE") {
    try {
      await evaluateAndTriggerBudgetNotifications(user.id, month, year, categoryId);
    } catch (err) {
      console.error("Budget evaluation error on delete:", err);
    }
  }

  revalidatePath("/transactions");
  revalidatePath("/budgets");
  revalidatePath("/dashboard");
  revalidatePath("/reports");
  revalidatePath("/notifications");

  return { success: true };
}
