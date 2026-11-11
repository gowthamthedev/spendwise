"use server";

import { prisma } from "@/lib/db/prisma";
import { getSessionUser } from "@/lib/auth/session";
import {
  categorySchema,
  updateCategorySchema,
  CategoryInput,
  UpdateCategoryInput,
} from "@/lib/validations/category.schema";
import { revalidatePath } from "next/cache";

export interface CategoryActionResult {
  success: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  data?: any;
}

export async function getCategoriesAction() {
  const user = await getSessionUser();
  if (!user) throw new Error("Unauthorized");

  const categories = await prisma.category.findMany({
    where: { userId: user.id },
    include: {
      _count: {
        select: {
          transactions: true,
          budgets: true,
        },
      },
    },
    orderBy: [{ type: "asc" }, { isDefault: "desc" }, { name: "asc" }],
  });

  return categories;
}

export async function createCategoryAction(
  input: CategoryInput
): Promise<CategoryActionResult> {
  const user = await getSessionUser();
  if (!user) return { success: false, error: "Unauthorized" };

  const validation = categorySchema.safeParse(input);
  if (!validation.success) {
    const fieldErrors: Record<string, string> = {};
    validation.error.errors.forEach((err) => {
      const field = err.path[0] as string;
      fieldErrors[field] = err.message;
    });
    return { success: false, error: "Validation failed", fieldErrors };
  }

  const { name, type, color } = validation.data;

  // Check duplicate
  const existing = await prisma.category.findUnique({
    where: {
      userId_name_type: {
        userId: user.id,
        name,
        type,
      },
    },
  });

  if (existing) {
    return {
      success: false,
      error: `A ${type.toLowerCase()} category with the name "${name}" already exists.`,
    };
  }

  const category = await prisma.category.create({
    data: {
      userId: user.id,
      name,
      type,
      color,
      isDefault: false,
    },
  });

  revalidatePath("/categories");
  revalidatePath("/transactions");
  revalidatePath("/dashboard");

  return { success: true, data: category };
}

export async function updateCategoryAction(
  input: UpdateCategoryInput
): Promise<CategoryActionResult> {
  const user = await getSessionUser();
  if (!user) return { success: false, error: "Unauthorized" };

  const validation = updateCategorySchema.safeParse(input);
  if (!validation.success) {
    const fieldErrors: Record<string, string> = {};
    validation.error.errors.forEach((err) => {
      const field = err.path[0] as string;
      fieldErrors[field] = err.message;
    });
    return { success: false, error: "Validation failed", fieldErrors };
  }

  const { id, name, type, color } = validation.data;

  const existing = await prisma.category.findFirst({
    where: { id, userId: user.id },
  });

  if (!existing) {
    return { success: false, error: "Category not found" };
  }

  // Check name conflict
  const duplicate = await prisma.category.findFirst({
    where: {
      userId: user.id,
      name,
      type,
      NOT: { id },
    },
  });

  if (duplicate) {
    return {
      success: false,
      error: `Another ${type.toLowerCase()} category with the name "${name}" already exists.`,
    };
  }

  const updated = await prisma.category.update({
    where: { id },
    data: { name, type, color },
  });

  revalidatePath("/categories");
  revalidatePath("/transactions");
  revalidatePath("/dashboard");

  return { success: true, data: updated };
}

export async function deleteCategoryAction(
  id: string
): Promise<CategoryActionResult> {
  const user = await getSessionUser();
  if (!user) return { success: false, error: "Unauthorized" };

  const category = await prisma.category.findFirst({
    where: { id, userId: user.id },
    include: {
      _count: {
        select: {
          transactions: true,
        },
      },
    },
  });

  if (!category) {
    return { success: false, error: "Category not found" };
  }

  // Mandatory Constraint: Block deletion if transactions exist
  if (category._count.transactions > 0) {
    return {
      success: false,
      error: `Cannot delete category "${category.name}": ${category._count.transactions} transaction(s) are currently linked to this category. Please reassign or delete these transactions first.`,
    };
  }

  await prisma.category.delete({
    where: { id },
  });

  revalidatePath("/categories");
  revalidatePath("/transactions");
  revalidatePath("/dashboard");

  return { success: true };
}

export async function reassignAndDeleteCategoryAction(
  idToDelete: string,
  targetCategoryId: string
): Promise<CategoryActionResult> {
  const user = await getSessionUser();
  if (!user) return { success: false, error: "Unauthorized" };

  if (idToDelete === targetCategoryId) {
    return { success: false, error: "Target category must be different from the category being deleted." };
  }

  const [catToDelete, targetCat] = await Promise.all([
    prisma.category.findFirst({ where: { id: idToDelete, userId: user.id } }),
    prisma.category.findFirst({ where: { id: targetCategoryId, userId: user.id } }),
  ]);

  if (!catToDelete) return { success: false, error: "Category to delete not found." };
  if (!targetCat) return { success: false, error: "Target category not found." };

  if (catToDelete.type !== targetCat.type) {
    return {
      success: false,
      error: `Cannot reassign ${catToDelete.type.toLowerCase()} transactions to a ${targetCat.type.toLowerCase()} category.`,
    };
  }

  // Atomically reassign transactions and delete category
  await prisma.$transaction(async (tx) => {
    // 1. Reassign all transactions
    await tx.transaction.updateMany({
      where: { userId: user.id, categoryId: idToDelete },
      data: { categoryId: targetCategoryId },
    });

    // 2. Remove any budget configured on the old category
    await tx.budget.deleteMany({
      where: { userId: user.id, categoryId: idToDelete },
    });

    // 3. Delete the category
    await tx.category.delete({
      where: { id: idToDelete },
    });
  });

  revalidatePath("/categories");
  revalidatePath("/transactions");
  revalidatePath("/budgets");
  revalidatePath("/dashboard");
  revalidatePath("/reports");

  return { success: true };
}
