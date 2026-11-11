import { CategoryType, PrismaClient } from "@prisma/client";

export const DEFAULT_CATEGORIES = [
  // Income Categories
  { name: "Salary", type: CategoryType.INCOME, color: "#10B981" },
  { name: "Freelance", type: CategoryType.INCOME, color: "#06B6D4" },
  { name: "Investments", type: CategoryType.INCOME, color: "#6366F1" },
  { name: "Other Income", type: CategoryType.INCOME, color: "#8B5CF6" },
  // Expense Categories
  { name: "Food & Dining", type: CategoryType.EXPENSE, color: "#F97316" },
  { name: "Rent & Housing", type: CategoryType.EXPENSE, color: "#EF4444" },
  { name: "Utilities", type: CategoryType.EXPENSE, color: "#F59E0B" },
  { name: "Transport", type: CategoryType.EXPENSE, color: "#3B82F6" },
  { name: "Shopping", type: CategoryType.EXPENSE, color: "#EC4899" },
  { name: "Health & Fitness", type: CategoryType.EXPENSE, color: "#14B8A6" },
  { name: "Education", type: CategoryType.EXPENSE, color: "#84CC16" },
  { name: "Entertainment", type: CategoryType.EXPENSE, color: "#A855F7" },
  { name: "Other Expense", type: CategoryType.EXPENSE, color: "#64748B" },
];

export async function seedDefaultCategoriesForUser(
  userId: string,
  tx?: Omit<PrismaClient, "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends">
) {
  const client = tx ?? (await import("@/lib/db/prisma")).prisma;

  const categories = DEFAULT_CATEGORIES.map((cat) => ({
    name: cat.name,
    type: cat.type,
    color: cat.color,
    isDefault: true,
    userId,
  }));

  // Create default categories for user
  for (const cat of categories) {
    await client.category.create({
      data: cat,
    });
  }
}
