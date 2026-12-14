import { useCallback, useEffect, useState } from "react";

/** Seconds left before an action (like "Resend code") can be used again. */
export function useCooldown(seconds: number, startImmediately = true) {
  const [remaining, setRemaining] = useState(startImmediately ? seconds : 0);

  useEffect(() => {
    if (remaining <= 0) return;
    const timer = setTimeout(() => setRemaining((r) => r - 1), 1000);
    return () => clearTimeout(timer);
  }, [remaining]);

  const restart = useCallback(() => setRemaining(seconds), [seconds]);
  return { remaining, restart, ready: remaining <= 0 };
}
