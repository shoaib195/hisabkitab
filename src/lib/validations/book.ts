import { z } from "zod";

export const BOOK_TYPES = ["personal", "business", "family", "other"] as const;
export type BookType = (typeof BOOK_TYPES)[number];

export const bookSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Book name is required")
    .max(60, "Book name is too long"),
  type: z.enum(BOOK_TYPES, { error: "Select a book type" }),
  currency: z
    .string()
    .trim()
    .min(3)
    .max(8)
    .optional()
    .default("PKR"),
  color: z
    .string()
    .regex(/^#([0-9a-fA-F]{6})$/, "Pick a colour")
    .optional()
    .default("#047857"),
});

export const bookPatchSchema = z.object({
  name: z.string().trim().min(1, "Book name is required").max(60).optional(),
  type: z.enum(BOOK_TYPES).optional(),
  currency: z.string().trim().min(3).max(8).optional(),
  color: z
    .string()
    .regex(/^#([0-9a-fA-F]{6})$/, "Pick a colour")
    .optional(),
});

export type BookInput = z.infer<typeof bookSchema>;
