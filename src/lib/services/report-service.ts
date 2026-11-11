import { prisma } from "@/lib/db/prisma";
import { Prisma } from "@prisma/client";
import { getMonthDateRange, getYearDateRange, getMonthShortName, MONTH_SHORT_NAMES } from "@/lib/utils/dates";

export interface CategorySummaryItem {
  categoryId: string;
  name: string;
  color: string;
  total: number;
  percentage: number;
}

export interface DailySpendingItem {
  day: number;
  label: string;
  amount: number;
}

export interface MonthlyReportData {
  month: number;
  year: number;
  totalIncome: number;
  totalExpenses: number;
  netSavings: number;
  savingsRate: number;
  categoryBreakdown: CategorySummaryItem[];
  dailySpending: DailySpendingItem[];
  topCategories: CategorySummaryItem[];
}

export interface MonthlyTrendItem {
  month: number;
  monthName: string;
  income: number;
  expense: number;
  savings: number;
}

export interface YearlyReportData {
  year: number;
  annualTotals: {
    totalIncome: number;
    totalExpenses: number;
    netSavings: number;
    averageMonthlyExpense: number;
  };
  monthlyTrends: MonthlyTrendItem[];
  categoryTotals: CategorySummaryItem[];
}

/**
 * Pure calculation helpers for reporting math
 */
export function calculateSavingsRate(totalIncome: number, totalExpenses: number): number {
  if (totalIncome <= 0) return 0;
  const net = totalIncome - totalExpenses;
  const rate = (net / totalIncome) * 100;
  return Math.round(rate * 100) / 100;
}

export function computeCategoryPercentages(
  categoryTotals: { categoryId: string; name: string; color: string; total: number }[],
  grandTotal: number
): CategorySummaryItem[] {
  if (grandTotal <= 0) {
    return categoryTotals.map((c) => ({ ...c, percentage: 0 }));
  }

  return categoryTotals.map((c) => ({
    ...c,
    percentage: Math.round((c.total / grandTotal) * 10000) / 100,
  }));
}

/**
 * Server-side report generator for a chosen month and year
 */
export async function getMonthlyReportData(
  userId: string,
  month: number,
  year: number
): Promise<MonthlyReportData> {
  const { startDate, endDate } = getMonthDateRange(year, month);

  // Fetch all transactions for this user in month
  const transactions = await prisma.transaction.findMany({
    where: {
      userId,
      date: {
        gte: startDate,
        lte: endDate,
      },
    },
    include: {
      category: true,
    },
    orderBy: { date: "asc" },
  });

  let totalIncome = 0;
  let totalExpenses = 0;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const dailyMap = new Map<number, number>();

  // Initialize dailyMap for every day in the month
  for (let d = 1; d <= daysInMonth; d++) {
    dailyMap.set(d, 0);
  }

  const categoryMap = new Map<string, { categoryId: string; name: string; color: string; total: number }>();

  for (const tx of transactions) {
    const numAmount = Number(tx.amount.toString());

    if (tx.type === "INCOME") {
      totalIncome += numAmount;
    } else {
      totalExpenses += numAmount;

      // Group by Day (UTC)
      const day = tx.date.getUTCDate();
      const currentDaySpend = dailyMap.get(day) ?? 0;
      dailyMap.set(day, currentDaySpend + numAmount);

      // Group by Category
      const catId = tx.categoryId;
      const existing = categoryMap.get(catId) || {
        categoryId: catId,
        name: tx.category.name,
        color: tx.category.color,
        total: 0,
      };
      existing.total += numAmount;
      categoryMap.set(catId, existing);
    }
  }

  // Format Daily Spending Array
  const dailySpending: DailySpendingItem[] = [];
  for (let d = 1; d <= daysInMonth; d++) {
    dailySpending.push({
      day: d,
      label: `${d} ${getMonthShortName(month)}`,
      amount: Math.round((dailyMap.get(d) ?? 0) * 100) / 100,
    });
  }

  // Format Category Breakdown Array (sorted by total descending)
  const sortedRawCategories = Array.from(categoryMap.values()).sort(
    (a, b) => b.total - a.total
  );

  const categoryBreakdown = computeCategoryPercentages(
    sortedRawCategories,
    totalExpenses
  );

  const topCategories = categoryBreakdown.slice(0, 5);
  const netSavings = Math.round((totalIncome - totalExpenses) * 100) / 100;
  const savingsRate = calculateSavingsRate(totalIncome, totalExpenses);

  return {
    month,
    year,
    totalIncome: Math.round(totalIncome * 100) / 100,
    totalExpenses: Math.round(totalExpenses * 100) / 100,
    netSavings,
    savingsRate,
    categoryBreakdown,
    dailySpending,
    topCategories,
  };
}

/**
 * Server-side report generator for a chosen year
 */
export async function getYearlyReportData(
  userId: string,
  year: number
): Promise<YearlyReportData> {
  const { startDate, endDate } = getYearDateRange(year);

  const transactions = await prisma.transaction.findMany({
    where: {
      userId,
      date: {
        gte: startDate,
        lte: endDate,
      },
    },
    include: {
      category: true,
    },
  });

  // 12 monthly slots
  const monthlyAgg = Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    monthName: MONTH_SHORT_NAMES[i],
    income: 0,
    expense: 0,
    savings: 0,
  }));

  let totalIncomeYear = 0;
  let totalExpensesYear = 0;
  const categoryMap = new Map<string, { categoryId: string; name: string; color: string; total: number }>();

  for (const tx of transactions) {
    const numAmount = Number(tx.amount.toString());
    const mIndex = tx.date.getUTCMonth(); // 0 - 11

    if (tx.type === "INCOME") {
      monthlyAgg[mIndex].income += numAmount;
      totalIncomeYear += numAmount;
    } else {
      monthlyAgg[mIndex].expense += numAmount;
      totalExpensesYear += numAmount;

      const catId = tx.categoryId;
      const existing = categoryMap.get(catId) || {
        categoryId: catId,
        name: tx.category.name,
        color: tx.category.color,
        total: 0,
      };
      existing.total += numAmount;
      categoryMap.set(catId, existing);
    }
  }

  // Calculate monthly savings
  for (const m of monthlyAgg) {
    m.income = Math.round(m.income * 100) / 100;
    m.expense = Math.round(m.expense * 100) / 100;
    m.savings = Math.round((m.income - m.expense) * 100) / 100;
  }

  const categoryTotals = computeCategoryPercentages(
    Array.from(categoryMap.values()).sort((a, b) => b.total - a.total),
    totalExpensesYear
  );

  const netSavingsYear = Math.round((totalIncomeYear - totalExpensesYear) * 100) / 100;
  const averageMonthlyExpense = Math.round((totalExpensesYear / 12) * 100) / 100;

  return {
    year,
    annualTotals: {
      totalIncome: Math.round(totalIncomeYear * 100) / 100,
      totalExpenses: Math.round(totalExpensesYear * 100) / 100,
      netSavings: netSavingsYear,
      averageMonthlyExpense,
    },
    monthlyTrends: monthlyAgg,
    categoryTotals,
  };
}
