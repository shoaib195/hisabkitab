"use client";

import { useEffect } from "react";
import { StatusScreen } from "@/components/shared/status-screen";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[app:error]", error);
  }, [error]);

  return <StatusScreen variant="error" digest={error.digest} onRetry={() => reset()} />;
}
