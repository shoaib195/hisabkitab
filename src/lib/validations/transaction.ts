import { z } from "zod";

export const transactionSchema = z.object({
  title: z
    .string()
    .min(1, "Title is required")
    .max(120, "Title is too long"),
  amount: z.coerce
    .number({ error: "Amount is required" })
    .positive("Amount must be greater than 0")
    .max(999999999999.99, "Amount is too large"),
  type: z.enum(["income", "expense"], {
    error: "Select a transaction type",
  }),
  categoryId: z.string().uuid("Select a category"),
  date: z.coerce.date({ error: "Date is required" }),
  paymentMethod: z
    .string()
    .min(1, "Payment method is required")
    .default("cash"),
  description: z
    .string()
    .max(500, "Description is too long")
    .optional()
    .nullable(),
});

export const transactionQuerySchema = z.object({
  search: z.string().optional(),
  type: z.enum(["income", "expense", "all"]).optional().default("all"),
  categoryId: z.string().uuid().optional(),
  sortBy: z.enum(["date", "amount", "title"]).optional().default("date"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
  page: z.coerce.number().int().positive().optional().default(1),
  pageSize: z.coerce.number().int().min(5).max(100).optional().default(10),
  from: z.string().optional(),
  to: z.string().optional(),
});

export type TransactionInput = z.infer<typeof transactionSchema>;
export type TransactionQuery = z.infer<typeof transactionQuerySchema>;
