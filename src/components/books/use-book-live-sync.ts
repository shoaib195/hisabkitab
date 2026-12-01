"use client";

import { useEffect, useRef } from "react";
import { apiFetch } from "@/lib/client-api";
import { requestForceLogout } from "@/lib/force-logout";
import { hisabApi } from "@/store/api/hisab-api";
import { useAppDispatch } from "@/store/hooks";
import { useBooks } from "@/components/books/use-books";

export const BOOK_SYNC_EVENT = "hisab:book-sync";

const LIVE_TAGS = [
  "Dashboard",
  "Analytics",
  "Transactions",
  "Notifications",
  "Invites",
  "Books",
] as const;

function sleep(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(new DOMException("Aborted", "AbortError"));
      },
      { once: true }
    );
  });
}

const liveLoops = new Map<string, AbortController>();

/** Keeps owner + members on the same book in lockstep — no reload. */
export function useBookLiveSync() {
  const dispatch = useAppDispatch();
  const { active } = useBooks();
  const bookId = active?.id;
  const lastVersion = useRef<string>("");

  useEffect(() => {
    lastVersion.current = "";
  }, [bookId]);

  useEffect(() => {
    if (!bookId) return;
    liveLoops.get(bookId)?.abort();
    const controller = new AbortController();
    liveLoops.set(bookId, controller);

    const applyVersion = (version: string) => {
      if (!version || version === lastVersion.current) return;
      const first = !lastVersion.current;
      lastVersion.current = version;
      if (first) return;
      dispatch(hisabApi.util.invalidateTags([...LIVE_TAGS]));
      window.dispatchEvent(new CustomEvent(BOOK_SYNC_EVENT, { detail: { bookId, version } }));
    };

    async function loop() {
      while (!controller.signal.aborted) {
        try {
          const params = new URLSearchParams({ bookId: bookId!, wait: "1" });
          if (lastVersion.current) params.set("since", lastVersion.current);
          const res = await apiFetch(`/api/sync?${params}`, {
            signal: controller.signal,
            cache: "no-store",
          });
          const json = (await res.json().catch(() => ({}))) as { version?: string };
          if (res.ok && json.version) {
            applyVersion(json.version);
            continue;
          }
          if (res.status === 401) {
            requestForceLogout();
            return;
          }
          await sleep(2_000, controller.signal);
        } catch (error) {
          if (controller.signal.aborted) return;
          if (error instanceof DOMException && error.name === "AbortError") return;
          try {
            await sleep(2_000, controller.signal);
          } catch {
            return;
          }
        }
      }
    }

    void loop();
    return () => {
      controller.abort();
      if (liveLoops.get(bookId) === controller) liveLoops.delete(bookId);
    };
  }, [bookId, dispatch]);
}
