"use client";

import React, { useState, useEffect } from "react";
import { createTransactionAction } from "@/lib/actions/transaction.actions";
import { getCategoriesAction } from "@/lib/actions/category.actions";
import { TransactionType, CategoryType } from "@prisma/client";
import { toISODateString } from "@/lib/utils/dates";
import { Plus, Loader2, AlertCircle, CheckCircle2, Zap } from "lucide-react";

interface Category {
  id: string;
  name: string;
  type: CategoryType;
  color: string;
}

interface QuickAddTransactionDialogProps {
  onSuccess?: () => void;
  triggerButton?: React.ReactNode;
}

export function QuickAddTransactionDialog({
  onSuccess,
  triggerButton,
}: QuickAddTransactionDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [type, setType] = useState<TransactionType>(TransactionType.EXPENSE);
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [date, setDate] = useState(toISODateString(new Date()));
  const [note, setNote] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSuccessToast, setShowSuccessToast] = useState(false);

  useEffect(() => {
    if (isOpen) {
      getCategoriesAction()
        .then((cats) => {
          setCategories(cats as unknown as Category[]);
          const firstCat = (cats as unknown as Category[]).find(
            (c) => c.type === type
          );
          if (firstCat) {
            setCategoryId((prev) => prev || firstCat.id);
          }
        })
        .catch(console.error);
    }
  }, [isOpen, type]);

  const setPresetDate = (daysAgo: number) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    setDate(toISODateString(d));
  };

  const handleOpen = () => {
    setAmount("");
    setNote("");
    setError(null);
    setDate(toISODateString(new Date()));
    setIsOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const res = await createTransactionAction({
        amount,
        type,
        categoryId,
        date,
        note: note || undefined,
      });

      if (!res.success) {
        setError(res.error || "Failed to add transaction");
        setIsLoading(false);
        return;
      }

      setIsOpen(false);
      setShowSuccessToast(true);
      setTimeout(() => setShowSuccessToast(false), 3000);
      if (onSuccess) onSuccess();
      else window.location.reload();
    } catch {
      setError("An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  const availableCategories = categories.filter((c) => c.type === type);

  return (
    <>
      {triggerButton ? (
        <div onClick={handleOpen}>{triggerButton}</div>
      ) : (
        <button
          onClick={handleOpen}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#14284B] hover:bg-[#1A3959] text-white text-xs font-semibold shadow-xs transition"
        >
          <Zap className="w-3.5 h-3.5" />
          Quick Add
        </button>
      )}

      {/* Success Notification Pill */}
      {showSuccessToast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#14284B] text-white px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 text-xs font-medium animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Transaction recorded successfully!</span>
        </div>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-2xl border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#14284B] dark:bg-[#9CC3E6] flex items-center justify-center text-white dark:text-[#14284B] font-bold text-xs">
                  ₹
                </div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Quick Add Transaction
                </h2>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-semibold p-1"
              >
                ✕
              </button>
            </div>

            {error && (
              <div className="mt-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 flex items-start gap-2 text-red-700 dark:text-red-300 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              {/* Type Switcher */}
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setType(TransactionType.EXPENSE);
                    const cat = categories.find((c) => c.type === "EXPENSE");
                    if (cat) setCategoryId(cat.id);
                  }}
                  className={`py-1.5 text-xs font-semibold rounded-lg transition ${
                    type === TransactionType.EXPENSE
                      ? "bg-white dark:bg-slate-900 text-rose-600 shadow-xs"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  Expense (−)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setType(TransactionType.INCOME);
                    const cat = categories.find((c) => c.type === "INCOME");
                    if (cat) setCategoryId(cat.id);
                  }}
                  className={`py-1.5 text-xs font-semibold rounded-lg transition ${
                    type === TransactionType.INCOME
                      ? "bg-white dark:bg-slate-900 text-emerald-600 shadow-xs"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  Income (+)
                </button>
              </div>

              {/* Amount */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                  Amount
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-slate-400 font-mono font-bold text-sm">
                    ₹
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    autoFocus
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-base font-mono font-bold focus:outline-none focus:ring-2 focus:ring-[#14284B] dark:focus:ring-[#9CC3E6] bg-white dark:bg-slate-950"
                  />
                </div>
                {/* Amount Quick Presets */}
                <div className="flex gap-1.5 mt-2">
                  {[100, 500, 1000, 2500, 5000].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setAmount(val.toString())}
                      className="px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                    >
                      ₹{val}
                    </button>
                  ))}
                </div>
              </div>

              {/* Category */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                  Category
                </label>
                <select
                  required
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#14284B] dark:focus:ring-[#9CC3E6] bg-white dark:bg-slate-950"
                >
                  <option value="" disabled>
                    Choose a category
                  </option>
                  {availableCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Date with Quick Chips */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    Date
                  </label>
                  <div className="flex gap-1.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setPresetDate(0)}
                      className="text-[#14284B] dark:text-[#9CC3E6] font-semibold hover:underline"
                    >
                      Today
                    </button>
                    <span className="text-slate-300">•</span>
                    <button
                      type="button"
                      onClick={() => setPresetDate(1)}
                      className="text-[#14284B] dark:text-[#9CC3E6] font-semibold hover:underline"
                    >
                      Yesterday
                    </button>
                  </div>
                </div>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#14284B] dark:focus:ring-[#9CC3E6] bg-white dark:bg-slate-950"
                />
              </div>

              {/* Note */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                  Description / Remarks
                </label>
                <input
                  type="text"
                  maxLength={255}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Lunch with colleagues, Metro card"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-[#14284B] dark:focus:ring-[#9CC3E6] bg-white dark:bg-slate-950"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-5 py-2 rounded-xl bg-[#14284B] hover:bg-[#1A3959] text-white text-xs font-semibold transition flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                >
                  {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
