"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  getMonthlyReportAction,
  getYearlyReportAction,
} from "@/lib/actions/report.actions";
import { formatCurrency } from "@/lib/utils/currency";
import { getMonthName, MONTH_NAMES } from "@/lib/utils/dates";
import { CategoryDonutChart } from "@/components/reports/CategoryDonutChart";
import { DailySpendingChart } from "@/components/reports/DailySpendingChart";
import { IncomeExpenseBarChart } from "@/components/reports/IncomeExpenseBarChart";
import { SavingsTrendLineChart } from "@/components/reports/SavingsTrendLineChart";
import {
  BarChart3,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
  PiggyBank,
  Percent,
  TrendingUp,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Printer,
  FileText,
} from "lucide-react";

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState<"MONTHLY" | "YEARLY">("MONTHLY");

  // Monthly State
  const [month, setMonth] = useState(() => new Date().getMonth() + 1);
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [monthlyData, setMonthlyData] = useState<any>(null);
  const [monthlyLoading, setMonthlyLoading] = useState(true);

  // Yearly State
  const [yearlyYear, setYearlyYear] = useState(() => new Date().getFullYear());
  const [yearlyData, setYearlyData] = useState<any>(null);
  const [yearlyLoading, setYearlyLoading] = useState(true);

  const fetchMonthly = useCallback(async () => {
    setMonthlyLoading(true);
    try {
      const data = await getMonthlyReportAction(month, year);
      setMonthlyData(data);
    } catch (err) {
      console.error("Failed to load monthly report:", err);
    } finally {
      setMonthlyLoading(false);
    }
  }, [month, year]);

  const fetchYearly = useCallback(async () => {
    setYearlyLoading(true);
    try {
      const data = await getYearlyReportAction(yearlyYear);
      setYearlyData(data);
    } catch (err) {
      console.error("Failed to load yearly report:", err);
    } finally {
      setYearlyLoading(false);
    }
  }, [yearlyYear]);

  useEffect(() => {
    if (activeTab === "MONTHLY") {
      fetchMonthly();
    } else {
      fetchYearly();
    }
  }, [activeTab, fetchMonthly, fetchYearly]);

  const stepMonth = (delta: number) => {
    let newM = month + delta;
    let newY = year;
    if (newM < 1) {
      newM = 12;
      newY -= 1;
    } else if (newM > 12) {
      newM = 1;
      newY += 1;
    }
    setMonth(newM);
    setYear(newY);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800 print:hidden">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14284B] dark:text-[#9CC3E6]">
            Financial Reports
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            In-depth analytics on spending trends, category distributions, and annual savings.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-xs transition"
            title="Print or save PDF statement"
          >
            <Printer className="w-3.5 h-3.5 text-slate-500" />
            Print Statement
          </button>

          {/* Tab Switcher */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setActiveTab("MONTHLY")}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                activeTab === "MONTHLY"
                  ? "bg-[#14284B] text-white shadow-xs dark:bg-[#9CC3E6] dark:text-[#14284B]"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setActiveTab("YEARLY")}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                activeTab === "YEARLY"
                  ? "bg-[#14284B] text-white shadow-xs dark:bg-[#9CC3E6] dark:text-[#14284B]"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
              }`}
            >
              Yearly
            </button>
          </div>
        </div>
      </div>

      {/* MONTHLY VIEW */}
      {activeTab === "MONTHLY" && (
        <div className="space-y-6">
          {/* Controls Bar with Stepper */}
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-3 print:hidden">
            <div className="flex items-center gap-2">
              <button
                onClick={() => stepMonth(-1)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                title="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 min-w-[120px] text-center">
                {getMonthName(month)} {year}
              </span>
              <button
                onClick={() => stepMonth(1)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                title="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-[#14284B]"
              >
                {MONTH_NAMES.map((m, idx) => (
                  <option key={m} value={idx + 1}>
                    {m}
                  </option>
                ))}
              </select>
              <select
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-[#14284B]"
              >
                {[2024, 2025, 2026, 2027].map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {monthlyLoading || !monthlyData ? (
            <div className="flex items-center justify-center p-16">
              <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
            </div>
          ) : monthlyData.totalIncome === 0 && monthlyData.totalExpenses === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                No transactions for {getMonthName(month)} {year}
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Try switching to November 2026 or recording income and expenses.
              </p>
              <button
                onClick={() => {
                  setMonth(11);
                  setYear(2026);
                }}
                className="mt-3 inline-flex items-center px-3 py-1.5 rounded-lg bg-[#14284B] hover:bg-[#1A3959] text-white text-xs font-semibold shadow-xs"
              >
                Jump to November 2026
              </button>
            </div>
          ) : (
            <>
              {/* Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="text-[11px] font-semibold uppercase tracking-wider">
                      Total Income
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-emerald-500" />
                  </div>
                  <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-2 tabular-nums">
                    {formatCurrency(monthlyData.totalIncome)}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    For {getMonthName(month)} {year}
                  </p>
                </div>

                <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="text-[11px] font-semibold uppercase tracking-wider">
                      Total Expenses
                    </span>
                    <ArrowDownRight className="w-4 h-4 text-rose-500" />
                  </div>
                  <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-2 tabular-nums">
                    {formatCurrency(monthlyData.totalExpenses)}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">All categorised spending</p>
                </div>

                <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="text-[11px] font-semibold uppercase tracking-wider">
                      Net Savings
                    </span>
                    <PiggyBank className="w-4 h-4 text-[#14284B] dark:text-[#9CC3E6]" />
                  </div>
                  <p
                    className={`text-2xl font-bold mt-2 tabular-nums ${
                      monthlyData.netSavings >= 0
                        ? "text-[#14284B] dark:text-[#9CC3E6]"
                        : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {formatCurrency(monthlyData.netSavings)}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">Income minus expenses</p>
                </div>

                <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="text-[11px] font-semibold uppercase tracking-wider">
                      Savings Rate
                    </span>
                    <Percent className="w-4 h-4 text-slate-400" />
                  </div>
                  <p className="text-2xl font-bold text-[#14284B] dark:text-[#9CC3E6] mt-2 tabular-nums">
                    {monthlyData.savingsRate}%
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">Percentage of income saved</p>
                </div>
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Category Donut Breakdown */}
                <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      Category Breakdown (Donut)
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Distribution of expenses by category for {getMonthName(month)} {year}
                    </p>
                  </div>
                  <div className="mt-4">
                    <CategoryDonutChart data={monthlyData.categoryBreakdown} />
                  </div>
                </div>

                {/* Daily Spending Bar Chart */}
                <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      Daily Spending Pattern
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Day-by-day expenditure across the month
                    </p>
                  </div>
                  <div className="mt-4">
                    <DailySpendingChart data={monthlyData.dailySpending} />
                  </div>
                </div>
              </div>

              {/* Top Categories Table */}
              <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Top Spending Categories
                </h3>
                {monthlyData.topCategories.length === 0 ? (
                  <p className="text-xs text-slate-400">No category expenditures recorded.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 dark:bg-slate-850 text-slate-500 uppercase tracking-wider text-[11px] border-b border-slate-200 dark:border-slate-800">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold">Rank</th>
                          <th className="px-4 py-2.5 font-semibold">Category</th>
                          <th className="px-4 py-2.5 font-semibold text-right">Amount</th>
                          <th className="px-4 py-2.5 font-semibold text-right">Share of Expenses</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                        {monthlyData.topCategories.map((c: any, index: number) => (
                          <tr key={c.categoryId}>
                            <td className="px-4 py-3 font-medium text-slate-400">
                              #{index + 1}
                            </td>
                            <td className="px-4 py-3">
                              <span className="inline-flex items-center gap-2">
                                <span
                                  className="w-2.5 h-2.5 rounded-full"
                                  style={{ backgroundColor: c.color }}
                                />
                                <span className="font-semibold text-slate-800 dark:text-slate-200">
                                  {c.name}
                                </span>
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right font-mono font-bold text-slate-900 dark:text-slate-100">
                              {formatCurrency(c.total)}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <span className="font-semibold text-[#14284B] dark:text-[#9CC3E6]">
                                {c.percentage}%
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* YEARLY VIEW */}
      {activeTab === "YEARLY" && (
        <div className="space-y-6">
          {/* Controls Bar */}
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between print:hidden">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Select Year
            </span>
            <select
              value={yearlyYear}
              onChange={(e) => setYearlyYear(Number(e.target.value))}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-[#14284B]"
            >
              {[2024, 2025, 2026, 2027].map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          {yearlyLoading || !yearlyData ? (
            <div className="flex items-center justify-center p-16">
              <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
            </div>
          ) : (
            <>
              {/* Annual Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="text-[11px] font-semibold uppercase tracking-wider">
                      Annual Income
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-emerald-500" />
                  </div>
                  <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-2 tabular-nums">
                    {formatCurrency(yearlyData.annualTotals.totalIncome)}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">Full year {yearlyYear}</p>
                </div>

                <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="text-[11px] font-semibold uppercase tracking-wider">
                      Annual Expenses
                    </span>
                    <ArrowDownRight className="w-4 h-4 text-rose-500" />
                  </div>
                  <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-2 tabular-nums">
                    {formatCurrency(yearlyData.annualTotals.totalExpenses)}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">Total spend over 12 months</p>
                </div>

                <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="text-[11px] font-semibold uppercase tracking-wider">
                      Net Annual Savings
                    </span>
                    <TrendingUp className="w-4 h-4 text-[#14284B] dark:text-[#9CC3E6]" />
                  </div>
                  <p
                    className={`text-2xl font-bold mt-2 tabular-nums ${
                      yearlyData.annualTotals.netSavings >= 0
                        ? "text-[#14284B] dark:text-[#9CC3E6]"
                        : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {formatCurrency(yearlyData.annualTotals.netSavings)}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">Year-end surplus</p>
                </div>

                <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="text-[11px] font-semibold uppercase tracking-wider">
                      Avg. Monthly Spend
                    </span>
                    <BarChart3 className="w-4 h-4 text-slate-400" />
                  </div>
                  <p className="text-2xl font-bold text-[#14284B] dark:text-[#9CC3E6] mt-2 tabular-nums">
                    {formatCurrency(yearlyData.annualTotals.averageMonthlyExpense)}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">Normalized monthly burn</p>
                </div>
              </div>

              {/* Grouped Bar: Income vs Expenses */}
              <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Income vs Expenses per Month ({yearlyYear})
                </h3>
                <p className="text-xs text-slate-400">
                  Grouped comparison of total inflows and outflows per calendar month
                </p>
                <div className="mt-4">
                  <IncomeExpenseBarChart data={yearlyData.monthlyTrends} />
                </div>
              </div>

              {/* Savings Trend Line */}
              <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Monthly Savings Trend ({yearlyYear})
                </h3>
                <p className="text-xs text-slate-400">
                  Surplus or deficit trajectory across the calendar year
                </p>
                <div className="mt-4">
                  <SavingsTrendLineChart data={yearlyData.monthlyTrends} />
                </div>
              </div>

              {/* Category Totals for the Year */}
              <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Annual Category Totals ({yearlyYear})
                </h3>
                {yearlyData.categoryTotals.length === 0 ? (
                  <p className="text-xs text-slate-400">No categorised expenses found for this year.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {yearlyData.categoryTotals.map((cat: any) => (
                      <div
                        key={cat.categoryId}
                        className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: cat.color }}
                          />
                          <div>
                            <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                              {cat.name}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {cat.percentage}% of annual expenses
                            </p>
                          </div>
                        </div>
                        <span className="font-mono font-bold text-xs text-slate-900 dark:text-slate-100">
                          {formatCurrency(cat.total)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
