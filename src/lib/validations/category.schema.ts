import { z } from "zod";
import { CategoryType } from "@prisma/client";

export const categorySchema = z.object({
  name: z
    .string()
    .min(1, "Category name is required")
    .max(50, "Category name must not exceed 50 characters")
    .trim(),
  type: z.nativeEnum(CategoryType, {
    errorMap: () => ({ message: "Type must be either INCOME or EXPENSE" }),
  }),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Color must be a valid 6-character hex code (e.g. #14284B)"),
});

export const updateCategorySchema = categorySchema.extend({
  id: z.string().min(1, "Category ID is required"),
});

export type CategoryInput = z.infer<typeof categorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
