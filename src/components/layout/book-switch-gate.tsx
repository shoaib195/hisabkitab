"use client";

import { useEffect, useRef, useState } from "react";
import { hisabApi } from "@/store/api/hisab-api";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { endBookSwitch } from "@/store/slices/book-slice";
import type { RootState } from "@/store";

const MIN_MS = 380;
const MAX_MS = 10_000;
const ARM_MS = 80;

function selectQueriesPending(state: RootState) {
  return Object.values(state[hisabApi.reducerPath].queries).some((q) => q?.status === "pending");
}

/** Holds the main-pane skeleton until the new book's queries settle. */
export function useBookSwitchGate() {
  const dispatch = useAppDispatch();
  const switching = useAppSelector((s) => s.books.switching);
  const pending = useAppSelector(selectQueriesPending);
  const started = useRef<number | null>(null);
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!switching) {
      started.current = null;
      setArmed(false);
      return;
    }
    if (!started.current) started.current = Date.now();
    const arm = window.setTimeout(() => setArmed(true), ARM_MS);
    const safety = window.setTimeout(() => dispatch(endBookSwitch()), MAX_MS);
    return () => {
      window.clearTimeout(arm);
      window.clearTimeout(safety);
    };
  }, [switching, dispatch]);

  useEffect(() => {
    if (!switching || !armed) return;
    if (pending) return;
    const elapsed = Date.now() - (started.current ?? Date.now());
    const wait = Math.max(0, MIN_MS - elapsed);
    const t = window.setTimeout(() => dispatch(endBookSwitch()), wait);
    return () => window.clearTimeout(t);
  }, [switching, armed, pending, dispatch]);
}
