"use client";

import { useEffect, useState } from "react";

const REFRESH_INTERVAL_MS = 15_000;

export function useInvitationClock(): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const refresh = () => {
      setNow(Date.now());
    };

    refresh();

    const intervalId = window.setInterval(refresh, REFRESH_INTERVAL_MS);

    window.addEventListener("focus", refresh);

    document.addEventListener("visibilitychange", refresh);

    return () => {
      window.clearInterval(intervalId);

      window.removeEventListener("focus", refresh);

      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  return now;
}
