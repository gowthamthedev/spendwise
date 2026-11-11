"use client";

import React, { useState, useEffect } from "react";
import {
  getCategoriesAction,
  createCategoryAction,
  updateCategoryAction,
  deleteCategoryAction,
  reassignAndDeleteCategoryAction,
} from "@/lib/actions/category.actions";
import { CategoryType } from "@prisma/client";
import {
  Tags,
  Plus,
  Edit2,
  Trash2,
  AlertCircle,
  Loader2,
  Check,
  ShieldAlert,
  ArrowRightLeft,
} from "lucide-react";

interface CategoryItem {
  id: string;
  name: string;
  type: CategoryType;
  color: string;
  isDefault: boolean;
  _count: {
    transactions: number;
    budgets: number;
  };
}

const PRESET_COLORS = [
  "#14284B", // Navy
  "#3B82F6", // Blue
  "#06B6D4", // Cyan
  "#10B981", // Emerald
  "#84CC16", // Lime
  "#F59E0B", // Amber
  "#F97316", // Orange
  "#EF4444", // Red
  "#EC4899", // Pink
  "#8B5CF6", // Purple
  "#64748B", // Slate
  "#14B8A6", // Teal
];

export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"ALL" | "EXPENSE" | "INCOME">("ALL");

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);
  const [name, setName] = useState("");
  const [type, setType] = useState<CategoryType>(CategoryType.EXPENSE);
  const [color, setColor] = useState(PRESET_COLORS[0]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Reassignment Modal State
  const [reassignModalOpen, setReassignModalOpen] = useState(false);
  const [categoryToReassign, setCategoryToReassign] = useState<CategoryItem | null>(null);
  const [targetCategoryId, setTargetCategoryId] = useState("");
  const [reassignSubmitting, setReassignSubmitting] = useState(false);
  const [reassignError, setReassignError] = useState<string | null>(null);

  // Delete Error State
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const loadCategories = async () => {
    try {
      const data = await getCategoriesAction();
      setCategories(data as unknown as CategoryItem[]);
    } catch (err) {
      console.error("Failed to load categories:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const openAddModal = () => {
    setEditingCategory(null);
    setName("");
    setType(CategoryType.EXPENSE);
    setColor(PRESET_COLORS[0]);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (cat: CategoryItem) => {
    setEditingCategory(cat);
    setName(cat.name);
    setType(cat.type);
    setColor(cat.color);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFormError(null);

    try {
      if (editingCategory) {
        const res = await updateCategoryAction({
          id: editingCategory.id,
          name,
          type,
          color,
        });
        if (!res.success) {
          setFormError(res.error || "Failed to update category");
          setIsSubmitting(false);
          return;
        }
      } else {
        const res = await createCategoryAction({
          name,
          type,
          color,
        });
        if (!res.success) {
          setFormError(res.error || "Failed to create category");
          setIsSubmitting(false);
          return;
        }
      }

      setModalOpen(false);
      await loadCategories();
    } catch {
      setFormError("An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (cat: CategoryItem) => {
    setDeleteError(null);

    // If transactions exist, guide user to reassign them!
    if (cat._count.transactions > 0) {
      setCategoryToReassign(cat);
      // Pick first other category of same type
      const otherCat = categories.find((c) => c.id !== cat.id && c.type === cat.type);
      setTargetCategoryId(otherCat?.id || "");
      setReassignError(null);
      setReassignModalOpen(true);
      return;
    }

    if (!confirm(`Are you sure you want to delete the category "${cat.name}"?`)) {
      return;
    }

    try {
      const res = await deleteCategoryAction(cat.id);
      if (!res.success) {
        setDeleteError(res.error || "Failed to delete category");
        return;
      }
      await loadCategories();
    } catch {
      setDeleteError("An unexpected error occurred while deleting.");
    }
  };

  const handleReassignAndDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryToReassign || !targetCategoryId) return;

    setReassignSubmitting(true);
    setReassignError(null);

    try {
      const res = await reassignAndDeleteCategoryAction(categoryToReassign.id, targetCategoryId);
      if (!res.success) {
        setReassignError(res.error || "Failed to reassign transactions.");
        setReassignSubmitting(false);
        return;
      }

      setReassignModalOpen(false);
      setCategoryToReassign(null);
      await loadCategories();
    } catch {
      setReassignError("An unexpected error occurred.");
    } finally {
      setReassignSubmitting(false);
    }
  };

  const filteredCategories = categories.filter((c) => {
    if (activeTab === "ALL") return true;
    return c.type === activeTab;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14284B] dark:text-[#9CC3E6]">
            Categories
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Manage standard and custom categories for categorizing income and expenses.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#14284B] hover:bg-[#1A3959] text-white text-xs font-semibold shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          Add Category
        </button>
      </div>

      {/* Delete Constraint Error Banner */}
      {deleteError && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 flex items-start gap-3 text-amber-800 dark:text-amber-200 text-xs">
          <ShieldAlert className="w-5 h-5 shrink-0 text-amber-600 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold">Category Deletion Blocked</p>
            <p className="mt-0.5">{deleteError}</p>
          </div>
          <button
            onClick={() => setDeleteError(null)}
            className="text-amber-600 hover:text-amber-800 text-xs font-semibold"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab("ALL")}
          className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
            activeTab === "ALL"
              ? "bg-[#14284B] text-white dark:bg-[#9CC3E6] dark:text-[#14284B]"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          All ({categories.length})
        </button>
        <button
          onClick={() => setActiveTab("EXPENSE")}
          className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
            activeTab === "EXPENSE"
              ? "bg-[#14284B] text-white dark:bg-[#9CC3E6] dark:text-[#14284B]"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          Expenses ({categories.filter((c) => c.type === "EXPENSE").length})
        </button>
        <button
          onClick={() => setActiveTab("INCOME")}
          className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
            activeTab === "INCOME"
              ? "bg-[#14284B] text-white dark:bg-[#9CC3E6] dark:text-[#14284B]"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          Income ({categories.filter((c) => c.type === "INCOME").length})
        </button>
      </div>

      {/* Category List */}
      {loading ? (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
        </div>
      ) : filteredCategories.length === 0 ? (
        <div className="text-center p-12 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
          <Tags className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            No categories found
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Create a custom category to get started.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCategories.map((cat) => (
            <div
              key={cat.id}
              className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between hover:border-slate-300 dark:hover:border-slate-700 transition"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0 shadow-xs"
                      style={{ backgroundColor: cat.color }}
                    />
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                      {cat.name}
                    </h3>
                  </div>

                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                      cat.type === "INCOME"
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                        : "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
                    }`}
                  >
                    {cat.type}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-2">
                  <span>
                    <strong className="text-slate-700 dark:text-slate-200">
                      {cat._count.transactions}
                    </strong>{" "}
                    transactions
                  </span>
                  <span>•</span>
                  <span>
                    <strong className="text-slate-700 dark:text-slate-200">
                      {cat._count.budgets}
                    </strong>{" "}
                    budgets
                  </span>
                  {cat.isDefault && (
                    <>
                      <span>•</span>
                      <span className="text-[10px] font-medium text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                        Default
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-1">
                <button
                  onClick={() => openEditModal(cat)}
                  className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 transition text-xs flex items-center gap-1"
                  title="Edit category"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  onClick={() => handleDelete(cat)}
                  className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition text-xs flex items-center gap-1"
                  title={
                    cat._count.transactions > 0
                      ? `Reassign or delete (${cat._count.transactions} transactions linked)`
                      : "Delete category"
                  }
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-xl border border-slate-200 dark:border-slate-800">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {editingCategory ? "Edit Category" : "Add Custom Category"}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {editingCategory
                ? "Update category name, type or palette."
                : "Create a new category to track specialized spending or income."}
            </p>

            {formError && (
              <div className="mt-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 flex items-start gap-2 text-red-700 dark:text-red-300 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveCategory} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                  Category Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Subscriptions, Groceries, Dividends"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#14284B] dark:focus:ring-[#9CC3E6] bg-white dark:bg-slate-950"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                  Transaction Type
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setType(CategoryType.EXPENSE)}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold border transition text-center ${
                      type === CategoryType.EXPENSE
                        ? "bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800"
                        : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    Expense
                  </button>
                  <button
                    type="button"
                    onClick={() => setType(CategoryType.INCOME)}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold border transition text-center ${
                      type === CategoryType.INCOME
                        ? "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800"
                        : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    Income
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                  Color Tag
                </label>
                <div className="flex flex-wrap gap-2 pt-1">
                  {PRESET_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className="w-7 h-7 rounded-full flex items-center justify-center transition-transform hover:scale-110 shadow-xs"
                      style={{ backgroundColor: c }}
                    >
                      {color === c && <Check className="w-3.5 h-3.5 text-white" />}
                    </button>
                  ))}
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
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reassign Transactions & Delete Modal */}
      {reassignModalOpen && categoryToReassign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-xl border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in-95">
            <div className="flex items-center gap-2.5 text-amber-600 dark:text-amber-400">
              <ArrowRightLeft className="w-5 h-5 shrink-0" />
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Reassign Transactions Before Delete
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
              Category <strong className="text-slate-800 dark:text-slate-200 font-semibold">{categoryToReassign.name}</strong> has <strong className="text-slate-800 dark:text-slate-200">{categoryToReassign._count.transactions}</strong> transaction(s) linked to it. Select a destination category to reassign them to before deletion:
            </p>

            {reassignError && (
              <div className="mt-3 p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 flex items-start gap-2 text-red-700 dark:text-red-300 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{reassignError}</span>
              </div>
            )}

            <form onSubmit={handleReassignAndDelete} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                  Reassign to Category
                </label>
                <select
                  required
                  value={targetCategoryId}
                  onChange={(e) => setTargetCategoryId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-[#14284B]"
                >
                  <option value="" disabled>
                    Choose replacement category
                  </option>
                  {categories
                    .filter(
                      (c) =>
                        c.id !== categoryToReassign.id &&
                        c.type === categoryToReassign.type
                    )
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setReassignModalOpen(false);
                    setCategoryToReassign(null);
                  }}
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reassignSubmitting || !targetCategoryId}
                  className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                >
                  {reassignSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Reassign & Delete
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
