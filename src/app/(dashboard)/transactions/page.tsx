"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  getTransactionsAction,
  createTransactionAction,
  updateTransactionAction,
  deleteTransactionAction,
} from "@/lib/actions/transaction.actions";
import { getCategoriesAction } from "@/lib/actions/category.actions";
import { TransactionType, CategoryType } from "@prisma/client";
import { formatCurrency } from "@/lib/utils/currency";
import { formatDateIndian, toISODateString } from "@/lib/utils/dates";
import {
  Receipt,
  Plus,
  Search,
  Filter,
  ArrowUpRight,
  ArrowDownRight,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Trash2,
  AlertCircle,
  Loader2,
  Calendar,
  X,
  Download,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";

interface Category {
  id: string;
  name: string;
  type: CategoryType;
  color: string;
}

interface TransactionItem {
  id: string;
  amount: string | any;
  type: TransactionType;
  date: Date | string;
  note: string | null;
  categoryId: string;
  category: Category;
}

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters State
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"ALL" | "INCOME" | "EXPENSE">("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Sorting State
  const [sortField, setSortField] = useState<"date" | "amount">("date");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  // Pagination & Aggregates State
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [aggregates, setAggregates] = useState({
    totalIncome: "0",
    totalExpense: "0",
    netSavings: "0",
  });

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<TransactionItem | null>(null);
  const [formType, setFormType] = useState<TransactionType>(TransactionType.EXPENSE);
  const [formAmount, setFormAmount] = useState("");
  const [formCategoryId, setFormCategoryId] = useState("");
  const [formDate, setFormDate] = useState(toISODateString(new Date()));
  const [formNote, setFormNote] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load Categories
  const loadCategories = async () => {
    try {
      const cats = await getCategoriesAction();
      setCategories(cats as unknown as Category[]);
    } catch (err) {
      console.error("Failed to load categories:", err);
    }
  };

  // Load Transactions
  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getTransactionsAction({
        search,
        type: typeFilter,
        categoryId: categoryFilter,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        page: currentPage,
        pageSize,
      });

      setTransactions(res.transactions as unknown as TransactionItem[]);
      setTotalPages(res.pagination.totalPages);
      setTotalCount(res.pagination.totalCount);
      setAggregates(res.aggregates);
    } catch (err) {
      console.error("Failed to load transactions:", err);
    } finally {
      setLoading(false);
    }
  }, [search, typeFilter, categoryFilter, startDate, endDate, currentPage]);

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  const handleResetFilters = () => {
    setSearch("");
    setTypeFilter("ALL");
    setCategoryFilter("ALL");
    setStartDate("");
    setEndDate("");
    setCurrentPage(1);
  };

  const handleToggleSort = (field: "date" | "amount") => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("desc");
    }
  };

  const sortedTransactions = [...transactions].sort((a, b) => {
    if (sortField === "date") {
      const tA = new Date(a.date).getTime();
      const tB = new Date(b.date).getTime();
      return sortOrder === "asc" ? tA - tB : tB - tA;
    } else {
      const aVal = parseFloat(a.amount.toString());
      const bVal = parseFloat(b.amount.toString());
      return sortOrder === "asc" ? aVal - bVal : bVal - aVal;
    }
  });

  const exportCSV = () => {
    if (transactions.length === 0) return;
    const headers = ["Date", "Type", "Category", "Amount (INR)", "Note"];
    const rows = transactions.map((t) => [
      toISODateString(new Date(t.date)),
      t.type,
      `"${t.category.name}"`,
      parseFloat(t.amount.toString()).toFixed(2),
      `"${(t.note || "").replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `spendwise_transactions_${toISODateString(new Date())}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const openAddModal = () => {
    setEditingTx(null);
    setFormType(TransactionType.EXPENSE);
    setFormAmount("");
    setFormDate(toISODateString(new Date()));
    setFormNote("");
    setFormError(null);

    const defaultCat = categories.find((c) => c.type === "EXPENSE");
    setFormCategoryId(defaultCat?.id || "");
    setModalOpen(true);
  };

  const openEditModal = (tx: TransactionItem) => {
    setEditingTx(tx);
    setFormType(tx.type);
    setFormAmount(tx.amount.toString());
    setFormDate(toISODateString(new Date(tx.date)));
    setFormCategoryId(tx.categoryId);
    setFormNote(tx.note || "");
    setFormError(null);
    setModalOpen(true);
  };

  const setPresetDate = (daysAgo: number) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    setFormDate(toISODateString(d));
  };

  const handleSaveTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFormError(null);

    try {
      if (editingTx) {
        const res = await updateTransactionAction({
          id: editingTx.id,
          amount: formAmount,
          type: formType,
          categoryId: formCategoryId,
          date: formDate,
          note: formNote,
        });

        if (!res.success) {
          setFormError(res.error || "Failed to update transaction");
          setIsSubmitting(false);
          return;
        }
      } else {
        const res = await createTransactionAction({
          amount: formAmount,
          type: formType,
          categoryId: formCategoryId,
          date: formDate,
          note: formNote,
        });

        if (!res.success) {
          setFormError(res.error || "Failed to create transaction");
          setIsSubmitting(false);
          return;
        }
      }

      setModalOpen(false);
      await fetchTransactions();
    } catch {
      setFormError("An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this transaction?")) return;

    try {
      const res = await deleteTransactionAction(id);
      if (res.success) {
        await fetchTransactions();
      } else {
        alert(res.error || "Failed to delete transaction");
      }
    } catch {
      alert("Error deleting transaction");
    }
  };

  const availableCategoriesForForm = categories.filter((c) => c.type === formType);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14284B] dark:text-[#9CC3E6]">
            Transactions
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Track and manage your income, expenses, and transaction history.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {transactions.length > 0 && (
            <button
              onClick={exportCSV}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-xs transition"
              title="Download CSV export"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              Export CSV
            </button>
          )}
          <button
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#14284B] hover:bg-[#1A3959] text-white text-xs font-semibold shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            Add Transaction
          </button>
        </div>
      </div>

      {/* Aggregate KPI Chips for Filtered Set */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Filtered Income
            </span>
            <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {formatCurrency(aggregates.totalIncome)}
            </p>
          </div>
          <div className="w-8 h-8 rounded-full bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600">
            <ArrowUpRight className="w-4 h-4" />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Filtered Expenses
            </span>
            <p className="text-lg font-bold text-rose-600 dark:text-rose-400 tabular-nums">
              {formatCurrency(aggregates.totalExpense)}
            </p>
          </div>
          <div className="w-8 h-8 rounded-full bg-rose-50 dark:bg-rose-950/50 flex items-center justify-center text-rose-600">
            <ArrowDownRight className="w-4 h-4" />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Net Balance
            </span>
            <p
              className={`text-lg font-bold tabular-nums ${
                parseFloat(aggregates.netSavings) >= 0
                  ? "text-[#14284B] dark:text-[#9CC3E6]"
                  : "text-rose-600 dark:text-rose-400"
              }`}
            >
              {formatCurrency(aggregates.netSavings)}
            </p>
          </div>
          <div className="w-8 h-8 rounded-full bg-[#EAF2FA] dark:bg-slate-800 flex items-center justify-center text-[#14284B] dark:text-[#9CC3E6]">
            <Receipt className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Search with Clear button */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search description/note..."
              className="w-full pl-9 pr-8 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-[#14284B] dark:focus:ring-[#9CC3E6] bg-white dark:bg-slate-950"
            />
            {search && (
              <button
                onClick={() => {
                  setSearch("");
                  setCurrentPage(1);
                }}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 text-xs"
              >
                ✕
              </button>
            )}
          </div>

          {/* Type Filter */}
          <div>
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value as any);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-[#14284B] dark:focus:ring-[#9CC3E6] bg-white dark:bg-slate-950 font-medium"
            >
              <option value="ALL">All Types</option>
              <option value="EXPENSE">Expense Only</option>
              <option value="INCOME">Income Only</option>
            </select>
          </div>

          {/* Category Filter */}
          <div>
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-[#14284B] dark:focus:ring-[#9CC3E6] bg-white dark:bg-slate-950 font-medium"
            >
              <option value="ALL">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.type})
                </option>
              ))}
            </select>
          </div>

          {/* Date Range Start */}
          <div>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Start Date"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-[#14284B] dark:focus:ring-[#9CC3E6] bg-white dark:bg-slate-950"
            />
          </div>

          {/* Date Range End */}
          <div>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="End Date"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-[#14284B] dark:focus:ring-[#9CC3E6] bg-white dark:bg-slate-950"
            />
          </div>
        </div>

        {(search || typeFilter !== "ALL" || categoryFilter !== "ALL" || startDate || endDate) && (
          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500">
            <span>Filtering applied • {totalCount} matching record(s)</span>
            <button
              onClick={handleResetFilters}
              className="flex items-center gap-1 text-[#14284B] dark:text-[#9CC3E6] font-semibold hover:underline"
            >
              <X className="w-3.5 h-3.5" />
              Reset All Filters
            </button>
          </div>
        )}
      </div>

      {/* Transaction Table */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
          </div>
        ) : sortedTransactions.length === 0 ? (
          <div className="text-center p-12">
            <Receipt className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              No transactions found
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Try adjusting your filters or record a new transaction.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase tracking-wider text-[11px] border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th
                    onClick={() => handleToggleSort("date")}
                    className="px-6 py-3.5 font-semibold cursor-pointer hover:text-slate-800 dark:hover:text-slate-200 transition select-none"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Date</span>
                      {sortField === "date" ? (
                        sortOrder === "asc" ? (
                          <ArrowUp className="w-3 h-3 text-[#14284B] dark:text-[#9CC3E6]" />
                        ) : (
                          <ArrowDown className="w-3 h-3 text-[#14284B] dark:text-[#9CC3E6]" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-300" />
                      )}
                    </div>
                  </th>
                  <th className="px-6 py-3.5 font-semibold">Category</th>
                  <th className="px-6 py-3.5 font-semibold">Description / Note</th>
                  <th
                    onClick={() => handleToggleSort("amount")}
                    className="px-6 py-3.5 font-semibold text-right cursor-pointer hover:text-slate-800 dark:hover:text-slate-200 transition select-none"
                  >
                    <div className="flex items-center justify-end gap-1.5">
                      <span>Amount</span>
                      {sortField === "amount" ? (
                        sortOrder === "asc" ? (
                          <ArrowUp className="w-3 h-3 text-[#14284B] dark:text-[#9CC3E6]" />
                        ) : (
                          <ArrowDown className="w-3 h-3 text-[#14284B] dark:text-[#9CC3E6]" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-300" />
                      )}
                    </div>
                  </th>
                  <th className="px-6 py-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {sortedTransactions.map((tx) => (
                  <tr
                    key={tx.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition"
                  >
                    <td className="px-6 py-4 font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {formatDateIndian(tx.date)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: tx.category.color }}
                        />
                        {tx.category.name}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-600 dark:text-slate-400 max-w-xs truncate">
                      {tx.note || "—"}
                    </td>
                    <td className="px-6 py-4 text-right font-mono font-bold whitespace-nowrap">
                      <span
                        className={
                          tx.type === "INCOME"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-slate-900 dark:text-slate-100"
                        }
                      >
                        {tx.type === "INCOME" ? "+" : "-"}
                        {formatCurrency(tx.amount)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => openEditModal(tx)}
                          className="p-1.5 rounded text-slate-400 hover:text-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                          title="Edit transaction"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(tx.id)}
                          className="p-1.5 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition"
                          title="Delete transaction"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="px-6 py-3.5 bg-slate-50 dark:bg-slate-850 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
            <span>
              Showing Page <strong className="text-slate-700 dark:text-slate-300">{currentPage}</strong> of{" "}
              <strong className="text-slate-700 dark:text-slate-300">{totalPages}</strong> ({totalCount} total)
            </span>

            <div className="flex items-center gap-1.5">
              <button
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-white dark:hover:bg-slate-800 transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-white dark:hover:bg-slate-800 transition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Transaction Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-xl border border-slate-200 dark:border-slate-800">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {editingTx ? "Edit Transaction" : "Record New Transaction"}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Add details for your income or expense entry.
            </p>

            {formError && (
              <div className="mt-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 flex items-start gap-2 text-red-700 dark:text-red-300 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveTransaction} className="mt-4 space-y-4">
              {/* Type Switcher */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                  Transaction Type
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setFormType(TransactionType.EXPENSE);
                      const matchingCat = categories.find((c) => c.type === "EXPENSE");
                      if (matchingCat) setFormCategoryId(matchingCat.id);
                    }}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold border transition text-center ${
                      formType === TransactionType.EXPENSE
                        ? "bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800"
                        : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    Expense
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFormType(TransactionType.INCOME);
                      const matchingCat = categories.find((c) => c.type === "INCOME");
                      if (matchingCat) setFormCategoryId(matchingCat.id);
                    }}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold border transition text-center ${
                      formType === TransactionType.INCOME
                        ? "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800"
                        : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    Income
                  </button>
                </div>
              </div>

              {/* Amount */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                  Amount (₹)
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
                    value={formAmount}
                    onChange={(e) => setFormAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full pl-8 pr-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#14284B] dark:focus:ring-[#9CC3E6] bg-white dark:bg-slate-950"
                  />
                </div>
                {/* Amount quick chips */}
                <div className="flex gap-1.5 mt-2">
                  {[100, 500, 1000, 2000, 5000].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setFormAmount(val.toString())}
                      className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-200"
                    >
                      ₹{val}
                    </button>
                  ))}
                </div>
              </div>

              {/* Category */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                  Category
                </label>
                <select
                  required
                  value={formCategoryId}
                  onChange={(e) => setFormCategoryId(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#14284B] dark:focus:ring-[#9CC3E6] bg-white dark:bg-slate-950"
                >
                  <option value="" disabled>
                    Select a category
                  </option>
                  {availableCategoriesForForm.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Date with quick chips */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Date
                  </label>
                  <div className="flex gap-1.5 text-[10px]">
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
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#14284B] dark:focus:ring-[#9CC3E6] bg-white dark:bg-slate-950"
                />
              </div>

              {/* Note / Description */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                  Note / Description (Optional)
                </label>
                <input
                  type="text"
                  maxLength={255}
                  value={formNote}
                  onChange={(e) => setFormNote(e.target.value)}
                  placeholder="e.g. Grocery trip, Client invoice #102"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#14284B] dark:focus:ring-[#9CC3E6] bg-white dark:bg-slate-950"
                />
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
                  Save Transaction
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
