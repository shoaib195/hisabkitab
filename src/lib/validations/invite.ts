import { z } from "zod";

export const inviteSchema = z.object({
  bookId: z.string().uuid("Select a book"),
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name is too long"),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z
    .string()
    .trim()
    .max(24, "Phone is too long")
    .regex(/^[0-9+\-\s()]*$/, "Enter a valid phone number")
    .optional()
    .or(z.literal("")),
  canTransactions: z.boolean().default(true),
  canIncome: z.boolean().default(true),
  canExpense: z.boolean().default(true),
  canAnalytics: z.boolean().default(true),
  canSettings: z.boolean().default(true),
});

export const accessFlagsSchema = z.object({
  canTransactions: z.boolean(),
  canIncome: z.boolean(),
  canExpense: z.boolean(),
  canAnalytics: z.boolean(),
  canSettings: z.boolean(),
});

const passwordRules = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .regex(/[A-Z]/, "Include at least one uppercase letter")
  .regex(/[a-z]/, "Include at least one lowercase letter")
  .regex(/[0-9]/, "Include at least one number")
  .regex(/[^A-Za-z0-9]/, "Include at least one special character");

export const acceptInviteSchema = z
  .object({
    token: z.string().min(16, "Invalid invite"),
    password: passwordRules.optional(),
    confirmPassword: z.string().optional(),
  })
  .refine(
    (data) => !data.password || data.password === data.confirmPassword,
    { message: "Passwords do not match", path: ["confirmPassword"] }
  );

export const setupInviteSchema = z
  .object({
    token: z.string().min(16, "Invalid invite"),
    password: passwordRules,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type InviteInput = z.infer<typeof inviteSchema>;
export type AcceptInviteInput = z.infer<typeof acceptInviteSchema>;
export type SetupInviteInput = z.infer<typeof setupInviteSchema>;
export type AccessFlagsInput = z.infer<typeof accessFlagsSchema>;
