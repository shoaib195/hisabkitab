export interface BookPermissions {
  transactions: boolean;
  analytics: boolean;
  settings: boolean;
}

export interface BookRecord {
  id: string;
  name: string;
  type: "personal" | "business" | "family" | "other";
  currency: string;
  color: string;
  createdAt: string;
  role?: "owner" | "collaborator";
  permissions?: BookPermissions;
}

export interface SummaryCardData {
  value: number;
  change: number;
}

export interface DashboardResponse {
  stats: {
    range: { from: string; to: string; key: string };
    cards: {
      totalBalance: SummaryCardData;
      totalIncome: SummaryCardData;
      totalExpenses: SummaryCardData;
      netSavings: SummaryCardData;
      monthIncome: SummaryCardData;
      monthExpenses: SummaryCardData;
      periodIncome: SummaryCardData;
      periodExpenses: SummaryCardData;
      periodSavings: SummaryCardData;
    };
  };
  series: {
    label: string;
    /** yyyy-MM (month) or yyyy-MM-dd (day / weekday) — formatted client-side. */
    key?: string;
    granularity?: "month" | "day" | "weekday";
    income: number;
    expense: number;
    savings: number;
  }[];
  expenseBreakdown: CategorySlice[];
  incomeBreakdown: CategorySlice[];
  recent: TransactionListItem[];
  topCategories: CategorySlice[];
}

export interface CategorySlice {
  categoryId: string | null;
  name: string;
  color: string;
  value: number;
  percentage: number;
}

export interface TransactionListItem {
  id: string;
  title: string;
  amount: string;
  type: "income" | "expense";
  date: string;
  paymentMethod: string | null;
  description?: string | null;
  categoryId?: string | null;
  categoryName: string | null;
  categoryColor: string | null;
  categoryIcon?: string | null;
}
