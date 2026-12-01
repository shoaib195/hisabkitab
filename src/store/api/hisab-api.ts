import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQueryWithReauth } from "@/store/api/base-query";
import type { BookRecord, DashboardResponse, TransactionListItem } from "@/types";
import type { TransactionInput } from "@/lib/validations/transaction";
import type { BookInput } from "@/lib/validations/book";

export interface TransactionsResponse {
  data: TransactionListItem[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
  totals: { income: number; expense: number; net: number };
}

export interface CategoryOption {
  id: string;
  name: string;
  type: "income" | "expense";
  color: string;
  icon?: string | null;
}

export interface ProfileResponse {
  user: {
    id: string;
    name: string;
    email: string;
    image: string | null;
    emailVerified: string | null;
    createdAt: string;
  };
  preferences: {
    currency: string;
    dateFormat: string;
    theme: string;
    emailNotifications: boolean;
    pushNotifications: boolean;
  };
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  read: boolean;
  createdAt: string;
}

export const hisabApi = createApi({
  reducerPath: "hisabApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    "Dashboard",
    "Analytics",
    "Transactions",
    "Categories",
    "Profile",
    "Notifications",
    "Books",
    "Invites",
  ],
  keepUnusedDataFor: 60,
  refetchOnFocus: true,
  refetchOnReconnect: true,
  endpoints: (build) => ({
    getDashboard: build.query<
      DashboardResponse,
      { range: string; from?: string; to?: string; bookId?: string }
    >({
      query: ({ range, from, to }) => {
        const params = new URLSearchParams({ range });
        if (from) params.set("from", from);
        if (to) params.set("to", to);
        return `/dashboard?${params}`;
      },
      providesTags: ["Dashboard"],
    }),
    getAnalytics: build.query<
      DashboardResponse & {
        insights?: string[];
        insightItems?: { code: string; values?: Record<string, string | number> }[];
      },
      { range: string; from?: string; to?: string; bookId?: string }
    >({
      query: ({ range, from, to }) => {
        const params = new URLSearchParams({ range });
        if (from) params.set("from", from);
        if (to) params.set("to", to);
        return `/analytics?${params}`;
      },
      providesTags: ["Analytics"],
    }),
    getTransactions: build.query<TransactionsResponse, string>({
      query: (qs) => `/transactions?${qs}`,
      providesTags: ["Transactions"],
    }),
    createTransaction: build.mutation<unknown, TransactionInput>({
      query: (body) => ({
        url: "/transactions",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Dashboard", "Analytics", "Transactions", "Notifications", "Invites"],
    }),
    updateTransaction: build.mutation<
      unknown,
      { id: string; body: TransactionInput }
    >({
      query: ({ id, body }) => ({
        url: `/transactions/${id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Dashboard", "Analytics", "Transactions", "Notifications", "Invites"],
    }),
    deleteTransaction: build.mutation<{ id: string }, string>({
      query: (id) => ({
        url: `/transactions/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Dashboard", "Analytics", "Transactions", "Notifications", "Invites"],
    }),
    getCategories: build.query<{ data: CategoryOption[] }, string | void>({
      query: (type) => (type ? `/categories?type=${type}` : "/categories"),
      providesTags: ["Categories"],
    }),
    getBooks: build.query<{ data: BookRecord[] }, void>({
      query: () => "/books",
      providesTags: ["Books"],
    }),
    createBook: build.mutation<BookRecord, BookInput>({
      query: (body) => ({ url: "/books", method: "POST", body }),
      invalidatesTags: ["Books", "Dashboard", "Analytics", "Transactions", "Notifications"],
    }),
    updateBook: build.mutation<BookRecord, { id: string; body: Partial<BookInput> }>({
      query: ({ id, body }) => ({ url: `/books/${id}`, method: "PATCH", body }),
      invalidatesTags: ["Books", "Dashboard", "Analytics"],
    }),
    deleteBook: build.mutation<{ id: string }, string>({
      query: (id) => ({ url: `/books/${id}`, method: "DELETE" }),
      invalidatesTags: ["Books", "Dashboard", "Analytics", "Transactions", "Notifications"],
    }),
    getProfile: build.query<ProfileResponse, void>({
      query: () => "/profile",
      providesTags: ["Profile"],
    }),
    patchProfile: build.mutation<unknown, unknown>({
      query: (body) => ({
        url: "/profile",
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Profile", "Notifications"],
    }),
    getNotifications: build.query<
      { data: NotificationItem[]; unread: number },
      void
    >({
      query: () => "/notifications",
      providesTags: ["Notifications"],
    }),
    patchNotifications: build.mutation<unknown, { id?: string; action?: string }>(
      {
        query: (body) => ({
          url: "/notifications",
          method: "PATCH",
          body,
        }),
        invalidatesTags: ["Notifications"],
      }
    ),
    getBookShare: build.query<
      {
        members: {
          id: string;
          userId: string;
          name: string;
          email: string;
          joinedAt: string;
          canTransactions: boolean;
          canIncome: boolean;
          canExpense: boolean;
          canAnalytics: boolean;
          canSettings: boolean;
        }[];
        invites: {
          id: string;
          name: string;
          email: string;
          phone: string | null;
          status: string;
          createdAt: string;
          expiresAt: string;
          canTransactions: boolean;
          canIncome: boolean;
          canExpense: boolean;
          canAnalytics: boolean;
          canSettings: boolean;
        }[];
        activity: { id: string; actorName: string; action: string; summary: string; createdAt: string }[];
      },
      string
    >({
      query: (bookId) => `/invites?bookId=${bookId}`,
      providesTags: ["Invites"],
    }),
    sendBookInvite: build.mutation<
      {
        email: string;
        existingAccount: boolean;
        emailSent: boolean;
        acceptUrl?: string;
      },
      {
        bookId: string;
        name: string;
        email: string;
        phone?: string;
        canTransactions?: boolean;
        canIncome?: boolean;
        canExpense?: boolean;
        canAnalytics?: boolean;
        canSettings?: boolean;
      }
    >({
      query: (body) => ({ url: "/invites", method: "POST", body }),
      invalidatesTags: ["Invites", "Notifications"],
    }),
    resendBookInvite: build.mutation<
      { email: string; emailSent: boolean; acceptUrl?: string },
      string
    >({
      query: (id) => ({ url: `/invites/${id}`, method: "POST" }),
      invalidatesTags: ["Invites", "Notifications"],
    }),
    revokeBookInvite: build.mutation<{ id: string }, string>({
      query: (id) => ({ url: `/invites/${id}`, method: "DELETE" }),
      invalidatesTags: ["Invites"],
    }),
    removeBookMember: build.mutation<{ id: string }, string>({
      query: (id) => ({ url: `/invites/members/${id}`, method: "DELETE" }),
      invalidatesTags: ["Invites", "Books", "Notifications"],
    }),
    updateBookMember: build.mutation<
      { id: string },
      {
        id: string;
        canTransactions: boolean;
        canIncome: boolean;
        canExpense: boolean;
        canAnalytics: boolean;
        canSettings: boolean;
      }
    >({
      query: ({ id, ...body }) => ({ url: `/invites/members/${id}`, method: "PATCH", body }),
      invalidatesTags: ["Invites", "Books", "Notifications"],
    }),
    updateBookInvite: build.mutation<
      { id: string },
      {
        id: string;
        canTransactions: boolean;
        canIncome: boolean;
        canExpense: boolean;
        canAnalytics: boolean;
        canSettings: boolean;
      }
    >({
      query: ({ id, ...body }) => ({ url: `/invites/${id}`, method: "PATCH", body }),
      invalidatesTags: ["Invites"],
    }),
  }),
});

export const {
  useGetBooksQuery,
  useCreateBookMutation,
  useUpdateBookMutation,
  useDeleteBookMutation,
  useGetDashboardQuery,
  useGetAnalyticsQuery,
  useGetTransactionsQuery,
  useCreateTransactionMutation,
  useUpdateTransactionMutation,
  useDeleteTransactionMutation,
  useGetCategoriesQuery,
  useGetProfileQuery,
  usePatchProfileMutation,
  useGetNotificationsQuery,
  usePatchNotificationsMutation,
  useGetBookShareQuery,
  useSendBookInviteMutation,
  useResendBookInviteMutation,
  useRevokeBookInviteMutation,
  useRemoveBookMemberMutation,
  useUpdateBookMemberMutation,
  useUpdateBookInviteMutation,
} = hisabApi;
