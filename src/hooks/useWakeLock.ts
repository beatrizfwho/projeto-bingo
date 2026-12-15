"use client";

import { useEffect, useRef, useState } from "react";

export function useWakeLock(enabled = true) {
  const [isActive, setIsActive] = useState(false);
  const sentinelRef = useRef<WakeLockSentinel | null>(null);

  useEffect(() => {
    if (
      !enabled ||
      typeof navigator === "undefined" ||
      !("wakeLock" in navigator) ||
      !navigator.wakeLock
    ) {
      return;
    }

    let cancelled = false;

    const requestLock = async () => {
      try {
        if (document.visibilityState !== "visible") return;
        const sentinel = await navigator.wakeLock.request("screen");
        if (cancelled) {
          await sentinel.release();
          return;
        }
        sentinelRef.current = sentinel;
        setIsActive(true);
        sentinel.addEventListener("release", () => {
          setIsActive(false);
        });
      } catch {
        // Silent fallback when Wake Lock is unsupported or blocked
        setIsActive(false);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void requestLock();
      }
    };

    void requestLock();
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (sentinelRef.current && !sentinelRef.current.released) {
        void sentinelRef.current.release().catch(() => {});
      }
      sentinelRef.current = null;
      setIsActive(false);
    };
  }, [enabled]);

  return { isActive };
}
