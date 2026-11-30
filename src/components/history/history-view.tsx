"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowDownLeft,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Pencil,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  SearchX,
  SlidersHorizontal,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { endOfDay, format, startOfDay } from "date-fns";
import { toast } from "sonner";
import { apiFetch } from "@/lib/client-api";
import { hisabApi, useGetProfileQuery } from "@/store/api/hisab-api";
import { useAppDispatch } from "@/store/hooks";
import { openAddTransaction } from "@/store/slices/ui-slice";
import { EmptyState } from "@/components/shared/empty-state";
import { DatePicker } from "@/components/shared/date-picker";
import { TransactionPanel } from "@/components/transactions/transaction-panel";
import { SidePanel, PanelIcon } from "@/components/ui/side-panel";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useLanguage } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";
import type { TransactionListItem } from "@/types";
import type { TransactionInput } from "@/lib/validations/transaction";

type TypeFilter = "all" | "income" | "expense";
type SortBy = "date" | "amount" | "title";
type SortOrder = "asc" | "desc";

interface CategoryOption {
  id: string;
  name: string;
  type: "income" | "expense";
  color: string;
}

interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

interface Totals {
  income: number;
  expense: number;
  net: number;
}

interface HistoryResponse {
  data: TransactionListItem[];
  pagination: Pagination;
  totals: Totals;
}

const PAGE_SIZES = [10, 20, 50, 100];
const ALL_CATEGORIES = "all";
const EMPTY_TOTALS: Totals = { income: 0, expense: 0, net: 0 };

function buildPageWindow(page: number, totalPages: number): number[] {
  const size = Math.min(5, totalPages);
  let start = Math.max(1, page - Math.floor(size / 2));
  const end = Math.min(totalPages, start + size - 1);
  start = Math.max(1, end - size + 1);
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

function SortHeader({
  label,
  field,
  sortBy,
  sortOrder,
  onSort,
  align = "start",
}: {
  label: string;
  field: SortBy;
  sortBy: SortBy;
  sortOrder: SortOrder;
  onSort: (field: SortBy) => void;
  align?: "start" | "end";
}) {
  const active = sortBy === field;
  const Icon = !active ? ArrowUpDown : sortOrder === "asc" ? ArrowUp : ArrowDown;
  return (
    <button
      type="button"
      onClick={() => onSort(field)}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-lg px-1.5 text-xs font-bold transition-colors hover:bg-muted hover:text-foreground",
        active ? "text-foreground" : "text-muted-foreground",
        align === "end" && "ms-auto"
      )}
    >
      {label}
      <Icon className="size-3.5" />
    </button>
  );
}

function TypeAvatar({ tx }: { tx: TransactionListItem }) {
  const { category } = useLanguage();
  const income = tx.type === "income";
  return (
    <span
      className="relative flex size-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white"
      style={{ background: tx.categoryColor || (income ? "var(--income)" : "var(--expense)") }}
    >
      {category(tx.categoryName).slice(0, 1)}
      <span
        className={cn(
          "absolute -end-1 -bottom-1 flex size-[18px] items-center justify-center rounded-full ring-2 ring-card",
          income ? "bg-income text-white" : "bg-expense text-white"
        )}
      >
        {income ? <ArrowDownLeft className="size-2.5" /> : <ArrowUpRight className="size-2.5" />}
      </span>
    </span>
  );
}

export function HistoryView() {
  const dispatch = useAppDispatch();
  const { t, f, msg, money, date, category, payment } = useLanguage();
  const { data: profile } = useGetProfileQuery();
  const currency = profile?.preferences.currency ?? "PKR";
  const dateFormat = profile?.preferences.dateFormat;

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [type, setType] = useState<TypeFilter>("all");
  const [categoryId, setCategoryId] = useState(ALL_CATEGORIES);
  const [sortBy, setSortBy] = useState<SortBy>("date");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [fromDate, setFromDate] = useState<Date>();
  const [toDate, setToDate] = useState<Date>();
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [rows, setRows] = useState<TransactionListItem[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, pageSize: 10, total: 0, totalPages: 1 });
  const [totals, setTotals] = useState<Totals>(EMPTY_TOTALS);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [editing, setEditing] = useState<TransactionListItem | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TransactionListItem | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Debounce the search box (300ms) and reset to the first page.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;
    apiFetch("/api/categories")
      .then((res) => (res.ok ? res.json() : { data: [] }))
      .then((json) => {
        if (!cancelled) setCategories(json.data || []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const filterParams = useMemo(() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (type !== "all") params.set("type", type);
    if (categoryId !== ALL_CATEGORIES) params.set("categoryId", categoryId);
    if (fromDate) params.set("from", startOfDay(fromDate).toISOString());
    if (toDate) params.set("to", endOfDay(toDate).toISOString());
    return params;
  }, [search, type, categoryId, fromDate, toDate]);

  const queryString = useMemo(() => {
    const params = new URLSearchParams(filterParams);
    params.set("sortBy", sortBy);
    params.set("sortOrder", sortOrder);
    params.set("page", String(page));
    params.set("pageSize", String(pageSize));
    return params.toString();
  }, [filterParams, sortBy, sortOrder, page, pageSize]);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await apiFetch(`/api/transactions?${queryString}`, { signal: controller.signal });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error || "Failed to load transactions");
        const result = json as HistoryResponse;
        setRows(result.data);
        setPagination(result.pagination);
        setTotals(result.totals);
        setHasLoaded(true);
        if (result.data.length === 0 && result.pagination.total > 0 && page > result.pagination.totalPages) {
          setPage(result.pagination.totalPages);
        }
      } catch (e) {
        if (controller.signal.aborted) return;
        setError(e instanceof Error ? e.message : "Failed to load transactions");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    load();
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryString, refreshKey]);

  const reload = useCallback(() => setRefreshKey((k) => k + 1), []);

  const visibleCategories = useMemo(
    () => (type === "all" ? categories : categories.filter((c) => c.type === type)),
    [categories, type]
  );
  const categoryItems = useMemo(
    () => [
      { value: ALL_CATEGORIES, label: t.history.allCategories },
      ...visibleCategories.map((c) => ({ value: c.id, label: category(c.name) })),
    ],
    [visibleCategories, t, category]
  );
  const sortItems = [
    { value: "date", label: t.history.sortDate },
    { value: "amount", label: t.history.sortAmount },
    { value: "title", label: t.history.sortTitle },
  ];
  const orderLabels: Record<SortOrder, string> =
    sortBy === "amount"
      ? { desc: t.history.highest, asc: t.history.lowest }
      : sortBy === "title"
        ? { desc: t.history.za, asc: t.history.az }
        : { desc: t.history.newest, asc: t.history.oldest };
  const pageSizeItems = PAGE_SIZES.map((n) => ({ value: String(n), label: f(t.history.perPage, { n }) }));

  const activeCategory = categories.find((c) => c.id === categoryId);
  const activeFilterCount =
    (search ? 1 : 0) + (type !== "all" ? 1 : 0) + (categoryId !== ALL_CATEGORIES ? 1 : 0) + (fromDate ? 1 : 0) + (toDate ? 1 : 0);
  const advancedCount = (categoryId !== ALL_CATEGORIES ? 1 : 0) + (fromDate ? 1 : 0) + (toDate ? 1 : 0);

  function handleTypeChange(next: TypeFilter) {
    setType(next);
    setPage(1);
    if (next !== "all") {
      const current = categories.find((c) => c.id === categoryId);
      if (current && current.type !== next) setCategoryId(ALL_CATEGORIES);
    }
  }

  function handleSort(field: SortBy) {
    if (sortBy === field) setSortOrder((o) => (o === "asc" ? "desc" : "asc"));
    else {
      setSortBy(field);
      setSortOrder(field === "title" ? "asc" : "desc");
    }
    setPage(1);
  }

  function clearFilters() {
    setSearchInput("");
    setSearch("");
    setType("all");
    setCategoryId(ALL_CATEGORIES);
    setFromDate(undefined);
    setToDate(undefined);
    setPage(1);
  }

  function openEdit(tx: TransactionListItem) {
    setEditing(tx);
    setEditOpen(true);
  }

  function openDelete(tx: TransactionListItem) {
    setDeleteTarget(tx);
    setDeleteOpen(true);
  }

  const editInitial = useMemo<(Partial<TransactionInput> & { id?: string }) | undefined>(() => {
    if (!editing) return undefined;
    return {
      id: editing.id,
      title: editing.title,
      amount: Number(editing.amount),
      type: editing.type,
      categoryId: editing.categoryId ?? "",
      date: new Date(editing.date),
      paymentMethod: editing.paymentMethod || "cash",
      description: editing.description ?? "",
    };
  }, [editing]);

  const invalidateAll = () =>
    dispatch(hisabApi.util.invalidateTags(["Dashboard", "Analytics", "Transactions", "Notifications"]));

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await apiFetch(`/api/transactions/${deleteTarget.id}`, { method: "DELETE" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(msg(json.error, t.history.deleteFailed));
        return;
      }
      toast.success(t.history.deleted);
      invalidateAll();
      setDeleteOpen(false);
      if (rows.length === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch {
      toast.error(t.common.networkError);
    } finally {
      setDeleting(false);
    }
  }

  async function handleExport() {
    setExporting(true);
    try {
      const res = await apiFetch(`/api/transactions/export?${filterParams}`);
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error || "Failed to export transactions");
      }
      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition") || "";
      const match = /filename="?([^";]+)"?/i.exec(disposition);
      const filename = match?.[1] || `hisab-kitab-transactions-${format(new Date(), "yyyyMMdd-HHmm")}.xlsx`;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success(t.history.exported);
    } catch (e) {
      toast.error(msg(e instanceof Error ? e.message : undefined, t.history.exportFailed));
    } finally {
      setExporting(false);
    }
  }

  const showSkeleton = loading && !hasLoaded;
  const isEmpty = !showSkeleton && !error && rows.length === 0;
  const rangeStart = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.pageSize + 1;
  const rangeEnd = Math.min(pagination.page * pagination.pageSize, pagination.total);

  const totalCards = [
    { label: t.stats.income, value: totals.income, icon: ArrowDownLeft, tone: "text-income", chip: "bg-income/10 text-income" },
    { label: t.stats.expenses, value: totals.expense, icon: ArrowUpRight, tone: "text-expense", chip: "bg-expense/10 text-expense" },
    {
      label: t.stats.netSavings,
      value: totals.net,
      icon: Wallet,
      tone: totals.net >= 0 ? "text-foreground" : "text-expense",
      chip: "bg-savings/12 text-savings",
    },
  ];

  const advancedFilters = (
    <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-6">
      <Select
        value={categoryId}
        items={categoryItems}
        onValueChange={(v) => {
          setCategoryId((v as string) ?? ALL_CATEGORIES);
          setPage(1);
        }}
      >
        <SelectTrigger aria-label={t.history.category} className="col-span-2 w-full md:col-span-1">
          <SelectValue />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>
          <SelectItem value={ALL_CATEGORIES}>{t.history.allCategories}</SelectItem>
          {visibleCategories.map((c) => (
            <SelectItem key={c.id} value={c.id}>
              <span className="size-2.5 rounded-full" style={{ background: c.color }} />
              {category(c.name)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={sortBy}
        items={sortItems}
        onValueChange={(v) => {
          setSortBy((v as SortBy) ?? "date");
          setPage(1);
        }}
      >
        <SelectTrigger aria-label={t.history.sortBy} className="w-full">
          <ArrowUpDown className="size-4 text-muted-foreground" />
          <SelectValue />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>
          {sortItems.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={sortOrder}
        items={[
          { value: "desc", label: orderLabels.desc },
          { value: "asc", label: orderLabels.asc },
        ]}
        onValueChange={(v) => {
          setSortOrder((v as SortOrder) ?? "desc");
          setPage(1);
        }}
      >
        <SelectTrigger aria-label={t.history.order} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>
          <SelectItem value="desc">{orderLabels.desc}</SelectItem>
          <SelectItem value="asc">{orderLabels.asc}</SelectItem>
        </SelectContent>
      </Select>

      <Select
        value={String(pageSize)}
        items={pageSizeItems}
        onValueChange={(v) => {
          setPageSize(Number(v) || 10);
          setPage(1);
        }}
      >
        <SelectTrigger aria-label={t.history.rowsPerPage} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>
          {pageSizeItems.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <DatePicker
        value={fromDate}
        onChange={(d) => {
          setFromDate(d);
          if (d && toDate && d > toDate) setToDate(undefined);
          setPage(1);
        }}
        placeholder={t.ranges.from}
        disabled={(d) => d > new Date()}
        clearable
        clearLabel={t.ranges.clearFrom}
      />
      <DatePicker
        value={toDate}
        onChange={(d) => {
          setToDate(d);
          setPage(1);
        }}
        placeholder={t.ranges.to}
        disabled={(d) => d > new Date() || (fromDate ? d < startOfDay(fromDate) : false)}
        clearable
        clearLabel={t.ranges.clearTo}
      />
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Totals */}
      <section>
        <div className="stagger grid grid-cols-3 gap-2.5 sm:gap-4">
          {totalCards.map((card) => (
            <div key={card.label} className="rounded-2xl border border-border/70 bg-card p-3 shadow-card sm:p-5">
              <div className="flex items-center gap-2.5">
                <span className={cn("hidden size-9 items-center justify-center rounded-xl sm:flex", card.chip)}>
                  <card.icon className="size-[18px]" />
                </span>
                <p className="text-xs font-semibold text-muted-foreground sm:text-sm">{card.label}</p>
              </div>
              {showSkeleton ? (
                <Skeleton className="mt-2.5 h-6 w-full max-w-28" />
              ) : (
                <p className={cn("num mt-1.5 font-display text-[0.9375rem] leading-tight font-extrabold tracking-tight break-words tabular-nums sm:mt-2.5 sm:text-2xl", card.tone)}>
                  {money(card.value, currency)}
                </p>
              )}
            </div>
          ))}
        </div>
        <p className="mt-2 px-1 text-xs text-muted-foreground">
          {f(t.history.totalsNote, { count: pagination.total.toLocaleString("en-US") })}
        </p>
      </section>

      {/* Toolbar */}
      <Card className="gap-0 p-3 sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-4 text-muted-foreground" aria-hidden />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t.history.searchPlaceholder}
              aria-label={t.history.searchLabel}
              className="ps-10 pe-11"
              type="search"
            />
            {searchInput && (
              <button
                type="button"
                aria-label={t.history.clearSearch}
                onClick={() => {
                  setSearchInput("");
                  setSearch("");
                  setPage(1);
                }}
                className="absolute inset-y-0 end-1 my-auto flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
          <Segmented
            ariaLabel={t.history.filters}
            className="lg:w-80"
            value={type}
            onChange={handleTypeChange}
            options={[
              { value: "all", label: t.history.all },
              { value: "income", label: t.history.income },
              { value: "expense", label: t.history.expense },
            ]}
          />
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="relative flex-1 lg:hidden"
              aria-expanded={filtersOpen}
              aria-controls="history-advanced-filters"
              onClick={() => setFiltersOpen((o) => !o)}
            >
              <SlidersHorizontal />
              {t.history.filters}
              {advancedCount > 0 && (
                <span className="num flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                  {advancedCount}
                </span>
              )}
            </Button>
            <Button variant="outline" size="icon" onClick={reload} disabled={loading} aria-label={t.common.refresh}>
              <RefreshCw className={cn("size-4", loading && "animate-spin")} />
            </Button>
            <Button className="flex-1 lg:flex-none" onClick={handleExport} disabled={exporting || (hasLoaded && pagination.total === 0)}>
              {exporting ? <Loader2 className="animate-spin" /> : <Download />}
              {exporting ? t.history.exporting : t.history.export}
            </Button>
          </div>
        </div>

        <div
          id="history-advanced-filters"
          className={cn("mt-3 border-t border-border/60 pt-3", filtersOpen ? "block" : "hidden lg:block")}
        >
          {advancedFilters}
        </div>

        {/* Active filter chips */}
        {activeFilterCount > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/60 pt-3">
            <span className="text-xs font-semibold text-muted-foreground">
              {f(t.history.filtersApplied, { count: activeFilterCount })}
            </span>
            {search && (
              <FilterChip label={`"${search}"`} onRemove={() => { setSearchInput(""); setSearch(""); setPage(1); }} removeLabel={t.history.clearSearch} />
            )}
            {type !== "all" && (
              <FilterChip label={type === "income" ? t.history.income : t.history.expense} onRemove={() => handleTypeChange("all")} removeLabel={t.common.clear} />
            )}
            {activeCategory && (
              <FilterChip label={category(activeCategory.name)} color={activeCategory.color} onRemove={() => setCategoryId(ALL_CATEGORIES)} removeLabel={t.common.clear} />
            )}
            {fromDate && <FilterChip label={`${t.ranges.from} ${date(fromDate)}`} onRemove={() => setFromDate(undefined)} removeLabel={t.ranges.clearFrom} />}
            {toDate && <FilterChip label={`${t.ranges.to} ${date(toDate)}`} onRemove={() => setToDate(undefined)} removeLabel={t.ranges.clearTo} />}
            <Button variant="link" size="sm" className="ms-auto h-8" onClick={clearFilters}>
              {t.common.clearAll}
            </Button>
          </div>
        )}
      </Card>

      {/* Results */}
      <div>
        {error && (
          <div role="alert" className="flex items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
            <p className="text-sm font-medium text-destructive">{msg(error, t.history.loadFailed)}</p>
            <Button size="sm" variant="outline" onClick={reload}>
              {t.common.retry}
            </Button>
          </div>
        )}

        {showSkeleton && (
          <Card className="gap-0 p-3 sm:p-4">
            <div className="space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="size-10 shrink-0 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-2/5" />
                    <Skeleton className="h-3 w-1/4" />
                  </div>
                  <Skeleton className="h-5 w-20" />
                </div>
              ))}
            </div>
          </Card>
        )}

        {isEmpty &&
          (activeFilterCount > 0 ? (
            <EmptyState icon={SearchX} title={t.history.noMatchTitle} description={t.history.noMatchBody} actionLabel={t.history.clearFilters} onAction={clearFilters} />
          ) : (
            <EmptyState
              icon={Receipt}
              title={t.history.noneTitle}
              description={t.history.noneBody}
              actionLabel={t.nav.newTransaction}
              actionIcon={Plus}
              onAction={() => dispatch(openAddTransaction())}
            />
          ))}

        {!showSkeleton && !error && rows.length > 0 && (
          <div className={cn("transition-opacity duration-200", loading && "pointer-events-none opacity-60")}>
            {/* Mobile list */}
            <ul className="stagger space-y-2 md:hidden">
              {rows.map((tx) => (
                <li key={tx.id} className="rounded-2xl border border-border/70 bg-card p-3 shadow-card">
                  <button type="button" onClick={() => openEdit(tx)} className="flex w-full items-start gap-3 text-start">
                    <TypeAvatar tx={tx} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-start justify-between gap-2">
                        <span className="truncate text-sm font-semibold">{tx.title}</span>
                        <span className={cn("num shrink-0 text-sm font-bold tabular-nums", tx.type === "income" ? "text-income" : "text-foreground")}>
                          {money(tx.type === "income" ? Number(tx.amount) : -Number(tx.amount), currency, { sign: true })}
                        </span>
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
                        <span>{category(tx.categoryName)}</span>
                        <span aria-hidden>·</span>
                        <span className="num">{date(tx.date, dateFormat)}</span>
                        <span aria-hidden>·</span>
                        <span>{payment(tx.paymentMethod)}</span>
                      </span>
                      {tx.description && <span className="mt-1.5 line-clamp-2 block text-xs text-muted-foreground">{tx.description}</span>}
                    </span>
                  </button>
                  <div className="mt-2.5 flex justify-end gap-1.5 border-t border-border/60 pt-2.5">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(tx)}>
                      <Pencil />
                      {t.common.edit}
                    </Button>
                    <Button variant="destructive-soft" size="sm" onClick={() => openDelete(tx)}>
                      <Trash2 />
                      {t.common.delete}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>

            {/* Desktop table */}
            <Card className="hidden gap-0 overflow-hidden p-0 md:flex">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50">
                    <tr className="border-b border-border/70">
                      <th scope="col" className="h-12 ps-4 text-start" aria-sort={sortBy === "title" ? (sortOrder === "asc" ? "ascending" : "descending") : "none"}>
                        <SortHeader label={t.history.colTransaction} field="title" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
                      </th>
                      <th scope="col" className="h-12 px-3 text-start text-xs font-bold text-muted-foreground">{t.history.colCategory}</th>
                      <th scope="col" className="h-12 px-3 text-start" aria-sort={sortBy === "date" ? (sortOrder === "asc" ? "ascending" : "descending") : "none"}>
                        <SortHeader label={t.history.colDate} field="date" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
                      </th>
                      <th scope="col" className="hidden h-12 px-3 text-start text-xs font-bold text-muted-foreground lg:table-cell">{t.history.colPayment}</th>
                      <th scope="col" className="h-12 px-3 text-end" aria-sort={sortBy === "amount" ? (sortOrder === "asc" ? "ascending" : "descending") : "none"}>
                        <SortHeader label={t.history.colAmount} field="amount" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} align="end" />
                      </th>
                      <th scope="col" className="h-12 w-28 pe-4 text-end text-xs font-bold text-muted-foreground">
                        <span className="sr-only">{t.history.colActions}</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((tx) => (
                      <tr key={tx.id} className="group border-b border-border/50 transition-colors last:border-0 hover:bg-muted/40">
                        <td className="py-3 ps-4">
                          <div className="flex items-center gap-3">
                            <TypeAvatar tx={tx} />
                            <div className="min-w-0 max-w-72">
                              <p className="truncate font-semibold">{tx.title}</p>
                              {tx.description && <p className="truncate text-xs text-muted-foreground">{tx.description}</p>}
                            </div>
                          </div>
                        </td>
                        <td className="px-3">
                          <span className="inline-flex items-center gap-2 rounded-full bg-muted/70 px-2.5 py-1 text-xs font-semibold">
                            <span className="size-2 rounded-full" style={{ background: tx.categoryColor || "#94a3b8" }} />
                            {category(tx.categoryName)}
                          </span>
                        </td>
                        <td className="num px-3 text-muted-foreground">{date(tx.date, dateFormat)}</td>
                        <td className="hidden px-3 text-muted-foreground lg:table-cell">{payment(tx.paymentMethod)}</td>
                        <td className={cn("num px-3 text-end font-bold tabular-nums", tx.type === "income" ? "text-income" : "text-foreground")}>
                          {money(tx.type === "income" ? Number(tx.amount) : -Number(tx.amount), currency, { sign: true })}
                        </td>
                        <td className="pe-4">
                          <div className="flex justify-end gap-1 opacity-70 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                            <Button variant="ghost" size="icon-sm" aria-label={f(t.history.editAria, { title: tx.title })} onClick={() => openEdit(tx)}>
                              <Pencil />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                              aria-label={f(t.history.deleteAria, { title: tx.title })}
                              onClick={() => openDelete(tx)}
                            >
                              <Trash2 />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* Pagination */}
            <nav aria-label={t.history.rowsPerPage} className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
              <p className="text-sm text-muted-foreground">
                {f(t.history.showing, {
                  from: rangeStart,
                  to: rangeEnd,
                  total: pagination.total.toLocaleString("en-US"),
                })}
              </p>
              <div className="flex items-center gap-1.5">
                <Button variant="outline" size="icon-sm" aria-label={t.history.prevPage} disabled={pagination.page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                  <ChevronLeft className="flip-rtl" />
                </Button>
                {buildPageWindow(pagination.page, pagination.totalPages).map((n) => (
                  <Button
                    key={n}
                    variant={n === pagination.page ? "default" : "ghost"}
                    size="icon-sm"
                    className="num"
                    aria-label={f(t.history.pageN, { n })}
                    aria-current={n === pagination.page ? "page" : undefined}
                    disabled={loading}
                    onClick={() => setPage(n)}
                  >
                    {n}
                  </Button>
                ))}
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label={t.history.nextPage}
                  disabled={pagination.page >= pagination.totalPages || loading}
                  onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                >
                  <ChevronRight className="flip-rtl" />
                </Button>
              </div>
            </nav>
          </div>
        )}
      </div>

      <TransactionPanel
        open={editOpen}
        onOpenChange={setEditOpen}
        initial={editInitial}
        onSuccess={() => {
          reload();
          invalidateAll();
        }}
      />

      {/* Delete confirmation — a side panel instead of a modal popup */}
      <SidePanel
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        dismissible={!deleting}
        size="sm"
        title={t.history.deleteTitle}
        description={t.history.deleteBody}
        icon={
          <PanelIcon tone="danger">
            <Trash2 />
          </PanelIcon>
        }
        footer={
          <div className="flex gap-2.5">
            <Button variant="outline" className="flex-1" disabled={deleting} onClick={() => setDeleteOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button variant="destructive" className="flex-1" onClick={confirmDelete} disabled={deleting}>
              {deleting ? <Loader2 className="animate-spin" /> : <Trash2 />}
              {deleting ? t.common.deleting : t.common.delete}
            </Button>
          </div>
        }
      >
        {deleteTarget && (
          <div className="rounded-2xl border border-border/70 bg-muted/40 p-4">
            <div className="flex items-center gap-3">
              <TypeAvatar tx={deleteTarget} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{deleteTarget.title}</p>
                <p className="text-xs text-muted-foreground">
                  {category(deleteTarget.categoryName)} · <span className="num">{date(deleteTarget.date, dateFormat)}</span>
                </p>
              </div>
            </div>
            <p className={cn("num mt-4 font-display text-3xl font-extrabold tracking-tight tabular-nums", deleteTarget.type === "income" ? "text-income" : "text-expense")}>
              {money(deleteTarget.type === "income" ? Number(deleteTarget.amount) : -Number(deleteTarget.amount), currency, { sign: true })}
            </p>
          </div>
        )}
      </SidePanel>
    </div>
  );
}

function FilterChip({
  label,
  color,
  onRemove,
  removeLabel,
}: {
  label: string;
  color?: string;
  onRemove: () => void;
  removeLabel: string;
}) {
  return (
    <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-card ps-3 pe-1 text-xs font-semibold">
      {color && <span className="size-2 rounded-full" style={{ background: color }} />}
      <span className="max-w-40 truncate">{label}</span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`${removeLabel}: ${label}`}
        className="flex size-6 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <X className="size-3.5" />
      </button>
    </span>
  );
}
