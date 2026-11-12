import React from "react";
import { getSessionUser } from "@/lib/auth/session";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { getMonthlyReportData } from "@/lib/services/report-service";
import { getBudgetsAction } from "@/lib/actions/budget.actions";
import { formatCurrency } from "@/lib/utils/currency";
import { formatDateIndian, getMonthName, MONTH_NAMES } from "@/lib/utils/dates";
import { CategoryDonutChart } from "@/components/reports/CategoryDonutChart";
import Link from "next/link";
import {
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
  PiggyBank,
  PieChart,
  Plus,
  ArrowRight,
  AlertTriangle,
  Calendar,
  Compass,
} from "lucide-react";

export const dynamic = "force-dynamic";

interface DashboardPageProps {
  searchParams?: {
    month?: string;
    year?: string;
  };
}

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const now = new Date();
  const currentMonth = searchParams?.month ? parseInt(searchParams.month) : (now.getMonth() + 1);
  const currentYear = searchParams?.year ? parseInt(searchParams.year) : now.getFullYear();

  // Fetch report data & budgets for selected month in parallel
  const [reportData, budgetData, recentTransactions, unreadNotifications] =
    await Promise.all([
      getMonthlyReportData(user.id, currentMonth, currentYear),
      getBudgetsAction(currentMonth, currentYear),
      prisma.transaction.findMany({
        where: { userId: user.id },
        include: { category: true },
        orderBy: [{ date: "desc" }, { createdAt: "desc" }],
        take: 5,
      }),
      prisma.notification.findMany({
        where: { userId: user.id, isRead: false },
        orderBy: { createdAt: "desc" },
        take: 2,
      }),
    ]);

  const overallBudget = budgetData.overallBudget;
  const categoryBudgets = budgetData.categoryBudgets.slice(0, 4);

  // Compute daily safe spend pace
  const daysInMonth = new Date(Date.UTC(currentYear, currentMonth, 0)).getUTCDate();
  const isCurrentPeriod = currentMonth === (now.getMonth() + 1) && currentYear === now.getFullYear();
  const currentDay = isCurrentPeriod ? now.getDate() : 1;
  const daysRemaining = Math.max(1, daysInMonth - currentDay);
  let dailySafeSpend: number | null = null;
  if (overallBudget) {
    const remainingNum = parseFloat(overallBudget.remaining);
    dailySafeSpend = remainingNum > 0 ? Math.round((remainingNum / daysRemaining) * 100) / 100 : 0;
  }

  return (
    <div className="space-y-6">
      {/* Welcome Onboarding Card for New Users */}
      {recentTransactions.length === 0 && !overallBudget && (
        <div className="p-6 rounded-2xl bg-gradient-to-r from-[#14284B] to-[#1A3959] text-white shadow-sm space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-white/10 flex items-center justify-center font-bold text-lg shrink-0">
              👋
            </div>
            <div>
              <h2 className="text-base font-bold">Welcome to SpendWise, {user.name}!</h2>
              <p className="text-xs text-slate-300">
                Your account is ready with default categories. Here is how to get started:
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <Link
              href="/transactions"
              className="p-3.5 rounded-xl bg-white/10 hover:bg-white/15 transition text-xs space-y-1 border border-white/10 block"
            >
              <p className="font-bold text-white flex items-center justify-between">
                <span>1. Add Income or Expense</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </p>
              <p className="text-[11px] text-slate-300">
                Record your salary or first spend with category tags.
              </p>
            </Link>

            <Link
              href="/budgets"
              className="p-3.5 rounded-xl bg-white/10 hover:bg-white/15 transition text-xs space-y-1 border border-white/10 block"
            >
              <p className="font-bold text-white flex items-center justify-between">
                <span>2. Set Budget Limits</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </p>
              <p className="text-[11px] text-slate-300">
                Define monthly spending caps to get 80% & 100% threshold alerts.
              </p>
            </Link>

            <Link
              href="/categories"
              className="p-3.5 rounded-xl bg-white/10 hover:bg-white/15 transition text-xs space-y-1 border border-white/10 block"
            >
              <p className="font-bold text-white flex items-center justify-between">
                <span>3. Explore Categories</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </p>
              <p className="text-[11px] text-slate-300">
                Add custom categories with personalized colors.
              </p>
            </Link>
          </div>
        </div>
      )}
      {/* Welcome Banner with Month Navigator */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14284B] dark:text-[#9CC3E6]">
            Dashboard
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Overview for <strong className="text-slate-800 dark:text-slate-200">{getMonthName(currentMonth)} {currentYear}</strong> • Welcome back, {user.name}
          </p>
        </div>

        {/* Quick Month Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <form className="flex items-center gap-1.5" method="GET">
            <select
              name="month"
              defaultValue={currentMonth}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200"
            >
              {MONTH_NAMES.map((m, idx) => (
                <option key={m} value={idx + 1}>
                  {m}
                </option>
              ))}
            </select>
            <select
              name="year"
              defaultValue={currentYear}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200"
            >
              {[2024, 2025, 2026, 2027].map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold transition"
            >
              View
            </button>
          </form>

          <Link
            href="/transactions"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#14284B] hover:bg-[#1A3959] text-white text-xs font-semibold shadow-xs transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Entry
          </Link>
        </div>
      </div>

      {/* Unread Alert Notification Banner */}
      {unreadNotifications.length > 0 && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-amber-900 dark:text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span className="font-semibold">
              Budget Alert: {unreadNotifications[0].message}
            </span>
          </div>
          <Link
            href="/notifications"
            className="text-xs font-bold text-amber-700 dark:text-amber-400 hover:underline shrink-0"
          >
            View Alerts →
          </Link>
        </div>
      )}

      {/* Current Month KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Income Card */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Monthly Income
            </span>
            <div className="w-7 h-7 rounded-full bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-2 tabular-nums">
            {formatCurrency(reportData.totalIncome)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">Inflows for {getMonthName(currentMonth)}</p>
        </div>

        {/* Expenses Card */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Monthly Expenses
            </span>
            <div className="w-7 h-7 rounded-full bg-rose-50 dark:bg-rose-950/50 flex items-center justify-center text-rose-600">
              <ArrowDownRight className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-2 tabular-nums">
            {formatCurrency(reportData.totalExpenses)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">Total outflow this month</p>
        </div>

        {/* Net Savings Card */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Net Savings
            </span>
            <div className="w-7 h-7 rounded-full bg-[#EAF2FA] dark:bg-slate-800 flex items-center justify-center text-[#14284B] dark:text-[#9CC3E6]">
              <PiggyBank className="w-4 h-4" />
            </div>
          </div>
          <p
            className={`text-2xl font-bold mt-2 tabular-nums ${
              reportData.netSavings >= 0
                ? "text-[#14284B] dark:text-[#9CC3E6]"
                : "text-rose-600 dark:text-rose-400"
            }`}
          >
            {formatCurrency(reportData.netSavings)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            Savings Rate: <strong className="text-slate-700 dark:text-slate-300">{reportData.savingsRate}%</strong>
          </p>
        </div>

        {/* Budget Status / Safe Spend Card */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Budget Pace
            </span>
            <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300">
              <Compass className="w-4 h-4" />
            </div>
          </div>
          {overallBudget ? (
            <>
              <p className="text-2xl font-bold text-[#14284B] dark:text-[#9CC3E6] mt-2 tabular-nums">
                {dailySafeSpend !== null && dailySafeSpend > 0 ? (
                  `${formatCurrency(dailySafeSpend)}/day`
                ) : (
                  "Limit Reached"
                )}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Safe pace for next {daysRemaining} days
              </p>
            </>
          ) : (
            <>
              <p className="text-2xl font-bold text-slate-400 mt-2">No Limit</p>
              <p className="text-[11px] text-slate-400 mt-1">
                <Link href="/budgets" className="text-[#14284B] dark:text-[#9CC3E6] hover:underline font-semibold">
                  + Configure Target
                </Link>
              </p>
            </>
          )}
        </div>
      </div>

      {/* Main Grid: Charts & Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Spending by Category Chart */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Spending by Category
                </h3>
                <p className="text-xs text-slate-400">
                  Expense distribution for {getMonthName(currentMonth)} {currentYear}
                </p>
              </div>
              <Link
                href="/reports"
                className="text-xs font-semibold text-[#14284B] dark:text-[#9CC3E6] hover:underline"
              >
                View Full Report →
              </Link>
            </div>
            <div className="pt-2">
              <CategoryDonutChart data={reportData.categoryBreakdown} />
            </div>
          </div>

          {/* Recent Transactions List */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Recent Transactions
                </h3>
                <p className="text-xs text-slate-400">
                  Latest financial entries
                </p>
              </div>
              <Link
                href="/transactions"
                className="text-xs font-semibold text-[#14284B] dark:text-[#9CC3E6] hover:underline"
              >
                View All →
              </Link>
            </div>

            {recentTransactions.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">
                No transactions recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="py-3 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: tx.category.color }}
                      />
                      <div>
                        <p className="font-semibold text-slate-800 dark:text-slate-200">
                          {tx.category.name}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {formatDateIndian(tx.date)} {tx.note && `• ${tx.note}`}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`font-mono font-bold tabular-nums ${
                        tx.type === "INCOME"
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-slate-900 dark:text-slate-100"
                      }`}
                    >
                      {tx.type === "INCOME" ? "+" : "-"}
                      {formatCurrency(tx.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column (1 Col) */}
        <div className="space-y-6">
          {/* Budget Progress Card */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Budget Targets
              </h3>
              <Link
                href="/budgets"
                className="text-xs font-semibold text-[#14284B] dark:text-[#9CC3E6] hover:underline"
              >
                Manage →
              </Link>
            </div>

            {/* Overall Bar */}
            {overallBudget && (
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-100 dark:border-slate-800 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    Overall Monthly
                  </span>
                  <span
                    className={`font-bold ${
                      overallBudget.percentage >= 100
                        ? "text-rose-600"
                        : overallBudget.percentage >= 80
                        ? "text-amber-600"
                        : "text-emerald-600"
                    }`}
                  >
                    {overallBudget.percentage}%
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      overallBudget.percentage >= 100
                        ? "bg-rose-600"
                        : overallBudget.percentage >= 80
                        ? "bg-amber-500"
                        : "bg-emerald-600"
                    }`}
                    style={{ width: `${Math.min(100, overallBudget.percentage)}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>Spent: {formatCurrency(overallBudget.spent)}</span>
                  <span>Limit: {formatCurrency(overallBudget.amount)}</span>
                </div>
              </div>
            )}

            {/* Category Budgets List */}
            <div className="space-y-3">
              {categoryBudgets.map((b) => (
                <div key={b.id} className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-700 dark:text-slate-300 font-medium truncate max-w-[140px]">
                      {b.category?.name}
                    </span>
                    <span
                      className={`font-bold tabular-nums ${
                        b.percentage >= 100
                          ? "text-rose-600"
                          : b.percentage >= 80
                          ? "text-amber-600"
                          : "text-slate-600 dark:text-slate-400"
                      }`}
                    >
                      {b.percentage}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        b.percentage >= 100
                          ? "bg-rose-600"
                          : b.percentage >= 80
                          ? "bg-amber-500"
                          : "bg-emerald-500"
                      }`}
                      style={{ width: `${Math.min(100, b.percentage)}%` }}
                    />
                  </div>
                </div>
              ))}

              {categoryBudgets.length === 0 && !overallBudget && (
                <div className="py-6 text-center text-xs text-slate-400">
                  <p>No budgets configured for this month.</p>
                  <Link
                    href="/budgets"
                    className="mt-2 inline-block font-semibold text-[#14284B] dark:text-[#9CC3E6] hover:underline"
                  >
                    + Set Monthly Targets →
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Quick Viva Action Cards */}
          <div className="p-6 rounded-2xl bg-[#EAF2FA] dark:bg-slate-900 border border-[#9CC3E6]/30 dark:border-slate-800 space-y-3">
            <h4 className="text-xs font-bold text-[#14284B] dark:text-[#9CC3E6] uppercase tracking-wider">
              Financial Tools
            </h4>
            <div className="space-y-2">
              <Link
                href="/reports"
                className="block p-3 rounded-xl bg-white dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 hover:border-[#14284B] transition"
              >
                📊 Monthly & Yearly Reports
              </Link>
              <Link
                href="/notifications"
                className="block p-3 rounded-xl bg-white dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 hover:border-[#14284B] transition"
              >
                🔔 Threshold Alerts & Notifications
              </Link>
              <Link
                href="/transactions"
                className="block p-3 rounded-xl bg-white dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 hover:border-[#14284B] transition"
              >
                🧾 Transaction Statement & Search
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
