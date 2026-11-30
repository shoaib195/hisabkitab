"use client";

import * as React from "react";

/** Simple 1s countdown. `start(n)` begins counting down from n seconds. */
export function useCountdown(initial = 0) {
  const [seconds, setSeconds] = React.useState(initial);

  React.useEffect(() => {
    if (seconds <= 0) return;
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds]);

  const start = React.useCallback((n: number) => setSeconds(n), []);

  return { seconds, start, active: seconds > 0 };
}
