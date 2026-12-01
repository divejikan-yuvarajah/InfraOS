"use client";

import { useCallback, useEffect, useState } from "react";

import { NARROW_PX } from "./chart-theme";

function useMediaQuery(query: string, initial: boolean): boolean {
  const [matches, setMatches] = useState(initial);
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia(query);
    const update = () => setMatches(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [query]);
  return matches;
}

/** Charts skip animation when the user asks for reduced motion. */
export function usePrefersReducedMotion(): boolean {
  return useMediaQuery("(prefers-reduced-motion: reduce)", false);
}

/** True below 640px: charts use fewer axis ticks. */
export function useIsNarrow(): boolean {
  return useMediaQuery(`(max-width: ${NARROW_PX - 1}px)`, false);
}

/** Legend toggle state. Hidden series are left out of the plot, never drawn as zero. */
export function useSeriesToggle() {
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const toggle = useCallback((key: string) => {
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);
  return { hidden, toggle };
}
