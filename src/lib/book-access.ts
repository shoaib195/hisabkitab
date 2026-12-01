export type BookPermissionKey = "transactions" | "income" | "expense" | "analytics" | "settings";

export type BookPermissions = Record<BookPermissionKey, boolean>;

export type AccessFlags = {
  canTransactions: boolean;
  canIncome: boolean;
  canExpense: boolean;
  canAnalytics: boolean;
  canSettings: boolean;
};

export const FULL_BOOK_PERMISSIONS: BookPermissions = {
  transactions: true,
  income: true,
  expense: true,
  analytics: true,
  settings: true,
};

export function normalizeAccessFlags(input?: Partial<AccessFlags> | null): AccessFlags {
  return {
    canTransactions: input?.canTransactions !== false,
    canIncome: input?.canIncome !== false,
    canExpense: input?.canExpense !== false,
    canAnalytics: input?.canAnalytics !== false,
    canSettings: input?.canSettings !== false,
  };
}

export function toBookPermissions(flags?: Partial<AccessFlags> | null): BookPermissions {
  const access = normalizeAccessFlags(flags);
  return {
    transactions: access.canTransactions,
    income: access.canIncome,
    expense: access.canExpense,
    analytics: access.canAnalytics,
    settings: access.canSettings,
  };
}

export function hasBookAccess(
  role: "owner" | "collaborator" | undefined,
  permissions: BookPermissions | undefined,
  key: BookPermissionKey | null | undefined
) {
  if (!key) return true;
  if (role !== "collaborator") return true;
  return (permissions ?? FULL_BOOK_PERMISSIONS)[key] !== false;
}

export function navPermission(
  key: "dashboard" | "analytics" | "history" | "settings"
): BookPermissionKey | null {
  if (key === "analytics") return "analytics";
  if (key === "history") return "transactions";
  if (key === "settings") return "settings";
  return null;
}
