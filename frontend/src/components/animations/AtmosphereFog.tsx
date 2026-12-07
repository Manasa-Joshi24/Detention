"use client";

import { useReducedMotion } from "motion/react";

export interface AtmosphereFogProps {
  className?: string;
  intensity?: "subtle" | "medium";
  disabled?: boolean;
}

export function AtmosphereFog({
  className = "",
  intensity = "medium",
  disabled = false,
}: AtmosphereFogProps) {
  const prefersReducedMotion = useReducedMotion();

  if (disabled) {
    return null;
  }

  const baseGradient =
    intensity === "subtle"
      ? "from-primary-container/25 via-secondary-container/10 to-transparent"
      : "from-primary-container/40 via-secondary-container/15 to-transparent";

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 bottom-0 h-72 overflow-hidden ${className}`.trim()}
    >
      <div
        className={`h-full w-[108%] -ml-[4%] bg-gradient-to-t ${baseGradient} ${
          prefersReducedMotion ? "" : "fog-layer"
        }`.trim()}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-surface/75 via-surface/20 to-transparent"
      />
    </div>
  );
}
