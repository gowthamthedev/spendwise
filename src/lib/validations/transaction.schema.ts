import { z } from "zod";
import { TransactionType } from "@prisma/client";

export const transactionSchema = z.object({
  amount: z
    .string()
    .min(1, "Amount is required")
    .regex(/^\d+(\.\d{1,2})?$/, "Amount must be a valid positive number with up to 2 decimal places")
    .refine((val) => parseFloat(val) > 0, "Amount must be greater than zero"),
  type: z.nativeEnum(TransactionType, {
    errorMap: () => ({ message: "Type must be either INCOME or EXPENSE" }),
  }),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"),
  categoryId: z.string().min(1, "Category is required"),
  note: z.string().max(255, "Note must not exceed 255 characters").optional().nullable(),
});

export const updateTransactionSchema = transactionSchema.extend({
  id: z.string().min(1, "Transaction ID is required"),
});

export const transactionFilterSchema = z.object({
  search: z.string().optional(),
  type: z.enum(["ALL", "INCOME", "EXPENSE"]).optional().default("ALL"),
  categoryId: z.string().optional().default("ALL"),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  pageSize: z.coerce.number().int().positive().optional().default(10),
});

export type TransactionInput = z.infer<typeof transactionSchema>;
export type UpdateTransactionInput = z.infer<typeof updateTransactionSchema>;
export type TransactionFilterInput = z.infer<typeof transactionFilterSchema>;
