"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  getBudgetsAction,
  setBudgetAction,
  deleteBudgetAction,
  copyBudgetsFromPreviousMonthAction,
} from "@/lib/actions/budget.actions";
import { getCategoriesAction } from "@/lib/actions/category.actions";
import { formatCurrency } from "@/lib/utils/currency";
import { getMonthName, MONTH_NAMES } from "@/lib/utils/dates";
import {
  PieChart,
  Plus,
  Edit2,
  Trash2,
  AlertCircle,
  Loader2,
  Copy,
  Calendar,
  Compass,
  CheckCircle2,
} from "lucide-react";

interface Category {
  id: string;
  name: string;
  type: string;
  color: string;
}

interface BudgetItem {
  id: string;
  amount: string;
  spent: string;
  remaining: string;
  percentage: number;
  threshold: "APPROACHING_80" | "EXCEEDED_100" | null;
  categoryId: string | null;
  category?: Category;
}

export default function BudgetsPage() {
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear());
  const [loading, setLoading] = useState(true);

  const [overallBudget, setOverallBudget] = useState<BudgetItem | null>(null);
  const [categoryBudgets, setCategoryBudgets] = useState<BudgetItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [totalExpensesThisMonth, setTotalExpensesThisMonth] = useState("0");

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<BudgetItem | null>(null);
  const [targetCategory, setTargetCategory] = useState("OVERALL");
  const [amount, setAmount] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCopying, setIsCopying] = useState(false);
  const [copyNotification, setCopyNotification] = useState<string | null>(null);

  const loadCategories = async () => {
    try {
      const cats = await getCategoriesAction();
      setCategories(cats.filter((c) => c.type === "EXPENSE") as unknown as Category[]);
    } catch (err) {
      console.error("Failed to load categories:", err);
    }
  };

  const fetchBudgets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getBudgetsAction(selectedMonth, selectedYear);
      setOverallBudget(res.overallBudget);
      setCategoryBudgets(res.categoryBudgets);
      setTotalExpensesThisMonth(res.totalExpensesThisMonth);
    } catch (err) {
      console.error("Failed to load budgets:", err);
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, selectedYear]);

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    fetchBudgets();
  }, [fetchBudgets]);

  const handleCopyFromPrevious = async () => {
    setIsCopying(true);
    setCopyNotification(null);
    try {
      const res = await copyBudgetsFromPreviousMonthAction(selectedMonth, selectedYear);
      if (res.success) {
        setCopyNotification(`Successfully copied ${res.data?.copiedCount || 0} budget(s) from previous month!`);
        setTimeout(() => setCopyNotification(null), 4000);
        await fetchBudgets();
      } else {
        alert(res.error || "No previous budgets found to copy.");
      }
    } catch {
      alert("Failed to copy budgets.");
    } finally {
      setIsCopying(false);
    }
  };

  const openAddModal = (presetCategory?: string) => {
    setEditingBudget(null);
    setTargetCategory(presetCategory || "OVERALL");
    setAmount("");
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (budget: BudgetItem) => {
    setEditingBudget(budget);
    setTargetCategory(budget.categoryId || "OVERALL");
    setAmount(budget.amount);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFormError(null);

    try {
      const res = await setBudgetAction({
        amount,
        month: selectedMonth,
        year: selectedYear,
        categoryId: targetCategory === "OVERALL" ? null : targetCategory,
      });

      if (!res.success) {
        setFormError(res.error || "Failed to set budget");
        setIsSubmitting(false);
        return;
      }

      setModalOpen(false);
      await fetchBudgets();
    } catch {
      setFormError("An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this budget limit?")) return;

    try {
      const res = await deleteBudgetAction(id);
      if (res.success) {
        await fetchBudgets();
      } else {
        alert(res.error || "Failed to delete budget");
      }
    } catch {
      alert("Error deleting budget");
    }
  };

  const getProgressBarColor = (percentage: number) => {
    if (percentage >= 100) return "bg-rose-600";
    if (percentage >= 80) return "bg-amber-500";
    return "bg-emerald-600";
  };

  // Remaining days in month
  const daysInMonth = new Date(Date.UTC(selectedYear, selectedMonth, 0)).getUTCDate();
  const currentDay = 11;
  const daysRemaining = Math.max(1, daysInMonth - currentDay);

  return (
    <div className="space-y-6">
      {/* Header with Month/Year Pickers */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14284B] dark:text-[#9CC3E6]">
            Budgets
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Set spending limits per category and monitor threshold notifications.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Month Selector */}
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#14284B] dark:focus:ring-[#9CC3E6] bg-white dark:bg-slate-950"
          >
            {MONTH_NAMES.map((m, idx) => (
              <option key={m} value={idx + 1}>
                {m}
              </option>
            ))}
          </select>

          {/* Year Selector */}
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#14284B] dark:focus:ring-[#9CC3E6] bg-white dark:bg-slate-950"
          >
            {[2024, 2025, 2026, 2027].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          {/* Copy from last month button */}
          <button
            onClick={handleCopyFromPrevious}
            disabled={isCopying}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-xs transition disabled:opacity-50"
            title="Clone budget targets from the previous month"
          >
            {isCopying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
            Copy Last Month
          </button>

          <button
            onClick={() => openAddModal()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#14284B] hover:bg-[#1A3959] text-white text-xs font-semibold shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            Set Budget
          </button>
        </div>
      </div>

      {copyNotification && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{copyNotification}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Overall Monthly Budget Hero Card */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
              <div>
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Overall Monthly Target • {getMonthName(selectedMonth)} {selectedYear}
                </span>
                <div className="flex items-baseline gap-3 mt-1">
                  <h2 className="text-2xl font-bold text-[#14284B] dark:text-slate-100 tabular-nums">
                    {overallBudget
                      ? formatCurrency(overallBudget.amount)
                      : "No Limit Set"}
                  </h2>
                  <span className="text-xs text-slate-500">
                    Spent:{" "}
                    <strong className="text-slate-800 dark:text-slate-200 tabular-nums">
                      {formatCurrency(totalExpensesThisMonth)}
                    </strong>
                  </span>
                </div>
              </div>

              <div>
                {overallBudget ? (
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                        overallBudget.percentage >= 100
                          ? "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
                          : overallBudget.percentage >= 80
                          ? "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                          : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                      }`}
                    >
                      {overallBudget.percentage}% Spent
                    </span>
                    <button
                      onClick={() => openEditModal(overallBudget)}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                      title="Edit Overall Budget"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => openAddModal("OVERALL")}
                    className="px-3 py-1.5 rounded-lg border border-dashed border-[#14284B] dark:border-[#9CC3E6] text-[#14284B] dark:text-[#9CC3E6] text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                  >
                    + Set Overall Monthly Budget
                  </button>
                )}
              </div>
            </div>

            {/* Progress Bar */}
            {overallBudget && (
              <div className="space-y-1.5">
                <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${getProgressBarColor(
                      overallBudget.percentage
                    )}`}
                    style={{
                      width: `${Math.min(100, overallBudget.percentage)}%`,
                    }}
                  />
                </div>
                <div className="flex justify-between text-xs text-slate-500 pt-1">
                  <span>
                    Remaining:{" "}
                    <strong
                      className={`tabular-nums ${
                        parseFloat(overallBudget.remaining) < 0
                          ? "text-rose-600 dark:text-rose-400 font-bold"
                          : "text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {formatCurrency(overallBudget.remaining)}
                    </strong>
                    {parseFloat(overallBudget.remaining) > 0 && (
                      <span className="text-[11px] text-slate-400 ml-2">
                        (Safe pace: ~{formatCurrency(parseFloat(overallBudget.remaining) / daysRemaining)}/day)
                      </span>
                    )}
                  </span>
                  <span>Limit: {formatCurrency(overallBudget.amount)}</span>
                </div>
              </div>
            )}
          </div>

          {/* Category Budgets Grid */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Category Spending Budgets ({categoryBudgets.length})
              </h3>
            </div>

            {categoryBudgets.length === 0 ? (
              <div className="p-8 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center">
                <PieChart className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  No category budgets set for {getMonthName(selectedMonth)} {selectedYear}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Add limits to individual categories like Food, Transport, and Entertainment to track thresholds.
                </p>
                <button
                  onClick={handleCopyFromPrevious}
                  className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-[#14284B] dark:text-[#9CC3E6] hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy Targets from Previous Month
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {categoryBudgets.map((b) => {
                  const remNum = parseFloat(b.remaining);
                  const safePace = remNum > 0 ? remNum / daysRemaining : 0;
                  return (
                    <div
                      key={b.id}
                      className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-3 h-3 rounded-full shrink-0"
                              style={{
                                backgroundColor: b.category?.color || "#14284B",
                              }}
                            />
                            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                              {b.category?.name || "Category"}
                            </h4>
                          </div>

                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              b.percentage >= 100
                                ? "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
                                : b.percentage >= 80
                                ? "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                                : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                            }`}
                          >
                            {b.percentage}%
                          </span>
                        </div>

                        <div className="flex items-baseline justify-between text-xs mb-2">
                          <span className="text-slate-500">
                            Spent:{" "}
                            <strong className="text-slate-800 dark:text-slate-200 tabular-nums">
                              {formatCurrency(b.spent)}
                            </strong>
                          </span>
                          <span className="text-slate-500">
                            Limit:{" "}
                            <strong className="text-slate-800 dark:text-slate-200 tabular-nums">
                              {formatCurrency(b.amount)}
                            </strong>
                          </span>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${getProgressBarColor(
                              b.percentage
                            )}`}
                            style={{ width: `${Math.min(100, b.percentage)}%` }}
                          />
                        </div>

                        <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400">
                          <span>
                            {remNum > 0 ? (
                              <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                                ~{formatCurrency(safePace)}/day left
                              </span>
                            ) : (
                              <span className="text-rose-600 dark:text-rose-400 font-medium">
                                Exceeded by {formatCurrency(Math.abs(remNum))}
                              </span>
                            )}
                          </span>
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            {formatCurrency(b.remaining)} left
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEditModal(b)}
                          className="p-1.5 rounded text-slate-400 hover:text-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 transition text-xs flex items-center gap-1"
                          title="Edit limit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => handleDelete(b.id)}
                          className="p-1.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition text-xs flex items-center gap-1"
                          title="Delete limit"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Set / Edit Budget Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-xl border border-slate-200 dark:border-slate-800">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {editingBudget ? "Update Budget Limit" : "Set Monthly Budget"}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              For {getMonthName(selectedMonth)} {selectedYear}
            </p>

            {formError && (
              <div className="mt-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 flex items-start gap-2 text-red-700 dark:text-red-300 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveBudget} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                  Budget Target
                </label>
                <select
                  disabled={!!editingBudget}
                  value={targetCategory}
                  onChange={(e) => setTargetCategory(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#14284B] dark:focus:ring-[#9CC3E6] bg-white dark:bg-slate-950 disabled:opacity-60"
                >
                  <option value="OVERALL">Overall Monthly Budget (All Expenses)</option>
                  <optgroup label="Expense Categories">
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                  Budget Limit (₹)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-slate-400 font-mono font-bold text-sm">
                    ₹
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="10000.00"
                    className="w-full pl-8 pr-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#14284B] dark:focus:ring-[#9CC3E6] bg-white dark:bg-slate-950"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-lg bg-[#14284B] hover:bg-[#1A3959] text-white text-xs font-semibold transition flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save Budget
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
