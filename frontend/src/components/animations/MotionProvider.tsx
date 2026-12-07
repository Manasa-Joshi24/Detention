"use client";

import { useEffect, type ReactNode } from "react";
import { MotionConfig } from "motion/react";
import { useHydrated } from "@/hooks/useHydrated";
import { useGameStore } from "@/stores/useGameStore";

export interface MotionProviderProps {
  children: ReactNode;
  reducedMotion?: "user" | "always" | "never";
}

export function MotionProvider({
  children,
  reducedMotion,
}: MotionProviderProps) {
  const hydrated = useHydrated();
  const storeReducedMotion = useGameStore(
    (state) => state.soundPreferences.reducedMotion,
  );

  const effectiveReducedMotion =
    reducedMotion ?? (hydrated && storeReducedMotion ? "always" : "user");

  useEffect(() => {
    if (!hydrated) return;
    if (storeReducedMotion) {
      document.documentElement.setAttribute("data-reduced-motion", "true");
    } else {
      document.documentElement.removeAttribute("data-reduced-motion");
    }
  }, [hydrated, storeReducedMotion]);

  return (
    <MotionConfig
      reducedMotion={effectiveReducedMotion}
      transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
    >
      {children}
    </MotionConfig>
  );
}
