"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { clearCredentials, setCredentials } from "@/store/slices/auth-slice";

export function AuthHydrator() {
  const { status } = useSession();
  const dispatch = useAppDispatch();
  const expiresAt = useAppSelector((s) => s.auth.expiresAt);
  const accessToken = useAppSelector((s) => s.auth.accessToken);

  useEffect(() => {
    if (status === "unauthenticated") {
      dispatch(clearCredentials());
      return;
    }
    if (status !== "authenticated") return;

    let cancelled = false;

    async function hydrate() {
      const res = await fetch("/api/auth/token", { credentials: "include" });
      if (!res.ok || cancelled) return;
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

  return null;
}
