import { z } from "zod";

export const budgetSchema = z.object({
  amount: z
    .string()
    .min(1, "Amount is required")
    .regex(/^\d+(\.\d{1,2})?$/, "Amount must be a valid positive number with up to 2 decimal places")
    .refine((val) => parseFloat(val) > 0, "Budget limit must be greater than zero"),
  month: z.coerce.number().int().min(1).max(12, "Month must be between 1 and 12"),
  year: z.coerce.number().int().min(2020).max(2035, "Year must be between 2020 and 2035"),
  categoryId: z.string().optional().nullable(),
});

export const updateBudgetSchema = z.object({
  id: z.string().min(1, "Budget ID is required"),
  amount: z
    .string()
    .min(1, "Amount is required")
    .regex(/^\d+(\.\d{1,2})?$/, "Amount must be a valid positive number with up to 2 decimal places")
    .refine((val) => parseFloat(val) > 0, "Budget limit must be greater than zero"),
});

export type BudgetInput = z.infer<typeof budgetSchema>;
export type UpdateBudgetInput = z.infer<typeof updateBudgetSchema>;
