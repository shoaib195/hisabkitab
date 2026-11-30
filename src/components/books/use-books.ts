"use client";

import { useEffect } from "react";
import { hisabApi, useGetBooksQuery } from "@/store/api/hisab-api";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { beginBookSwitch, persistActiveBookId, setActiveBookId } from "@/store/slices/book-slice";

export function useBooks() {
  const dispatch = useAppDispatch();
  const activeBookId = useAppSelector((s) => s.books.activeBookId);
  const switching = useAppSelector((s) => s.books.switching);
  const { data, isLoading, isFetching } = useGetBooksQuery();
  const books = data?.data ?? [];
  const active = books.find((b) => b.id === activeBookId) ?? books[0] ?? null;

  useEffect(() => {
    if (!books.length) {
      if (activeBookId) {
        dispatch(setActiveBookId(null));
        persistActiveBookId(null);
      }
      return;
    }
    const valid = books.some((b) => b.id === activeBookId);
    if (!valid) {
      dispatch(setActiveBookId(books[0].id));
      persistActiveBookId(books[0].id);
    }
  }, [books, activeBookId, dispatch]);

  const selectBook = (id: string) => {
    if (id === activeBookId) return;
    dispatch(beginBookSwitch());
    dispatch(setActiveBookId(id));
    persistActiveBookId(id);
    dispatch(hisabApi.util.invalidateTags(["Dashboard", "Analytics", "Transactions"]));
  };

  return { books, active, isLoading, isFetching, switching, selectBook };
}
