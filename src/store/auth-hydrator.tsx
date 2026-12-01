"use client";

import { useEffect, useRef } from "react";
import { signOut, useSession } from "next-auth/react";
import { ACCOUNT_REVOKED_EVENT, isPublicAuthPath } from "@/lib/force-logout";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { clearCredentials, setCredentials } from "@/store/slices/auth-slice";

let loggingOut = false;

function kickToLogin(reason: "removed" | "session" = "session") {
  if (loggingOut || typeof window === "undefined") return;
  if (isPublicAuthPath(window.location.pathname)) return;
  loggingOut = true;
  const query = reason === "removed" ? "removed=1" : "session=1";
  void signOut({ callbackUrl: `/login?${query}` }).finally(() => {
    loggingOut = false;
  });
}

export function AuthHydrator() {
  const { status } = useSession();
  const dispatch = useAppDispatch();
  const expiresAt = useAppSelector((s) => s.auth.expiresAt);
  const accessToken = useAppSelector((s) => s.auth.accessToken);
  const watchAbort = useRef<AbortController | null>(null);

  useEffect(() => {
    const onRevoked = () => {
      dispatch(clearCredentials());
      if (typeof window === "undefined") return;
      if (isPublicAuthPath(window.location.pathname)) return;
      kickToLogin();
    };
    window.addEventListener(ACCOUNT_REVOKED_EVENT, onRevoked);
    return () => window.removeEventListener(ACCOUNT_REVOKED_EVENT, onRevoked);
  }, [dispatch]);

  useEffect(() => {
    if (status === "unauthenticated") {
      dispatch(clearCredentials());
      if (typeof window !== "undefined" && !isPublicAuthPath(window.location.pathname)) {
        kickToLogin();
      }
      return;
    }
    if (status !== "authenticated") return;

    let cancelled = false;

    async function hydrate() {
      const res = await fetch("/api/auth/token", { credentials: "include" });
      if (cancelled) return;
      if (res.status === 401) {
        kickToLogin();
        return;
      }
      if (!res.ok) return;
      const json = await res.json();
      dispatch(
        setCredentials({
          accessToken: json.accessToken,
          expiresIn: json.expiresIn,
          user: json.user,
        })
      );
    }

    const needsRefresh =
      !accessToken || !expiresAt || expiresAt - Date.now() < 60_000;

    if (needsRefresh) {
      hydrate();
    }

    const id = window.setInterval(hydrate, 10 * 60 * 1000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [status, dispatch, accessToken, expiresAt]);

  useEffect(() => {
    if (status !== "authenticated") {
      watchAbort.current?.abort();
      watchAbort.current = null;
      return;
    }

    const controller = new AbortController();
    watchAbort.current?.abort();
    watchAbort.current = controller;

    async function watch() {
      while (!controller.signal.aborted) {
        try {
          const res = await fetch("/api/auth/watch?wait=1", {
            credentials: "include",
            signal: controller.signal,
            cache: "no-store",
          });
          if (controller.signal.aborted) return;
          if (res.status === 401) {
            const json = (await res.json().catch(() => ({}))) as { code?: string };
            kickToLogin(json.code === "ACCOUNT_DELETED" ? "removed" : "session");
            return;
          }
        } catch (error) {
          if (controller.signal.aborted) return;
          if (error instanceof DOMException && error.name === "AbortError") return;
          await new Promise((r) => setTimeout(r, 1_500));
        }
      }
    }

    void watch();
    return () => controller.abort();
  }, [status]);

  return null;
}
