"use client";

import { Clock } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

export interface MidnightClockProps {
  timeText?: string;
  size?: "sm" | "md";
  animate?: boolean;
  className?: string;
}

export function MidnightClock({
  timeText = "12:00 AM",
  size = "md",
  animate = true,
  className = "",
}: MidnightClockProps) {
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = animate && !prefersReducedMotion;

  const sizeStyles =
    size === "sm"
      ? "gap-gutter-xs px-gutter-sm py-gutter-xs text-mono-sm"
      : "gap-gutter-sm px-gutter-md py-gutter-sm text-mono-md";

  const iconSize = size === "sm" ? 16 : 20;

  const colonIndex = timeText.indexOf(":");
  const hasColon = colonIndex !== -1;
  const beforeColon = hasColon ? timeText.slice(0, colonIndex) : timeText;
  const afterColon = hasColon ? timeText.slice(colonIndex + 1) : "";

  return (
    <motion.div
      role="status"
      aria-label={`Midnight clock ${timeText}`}
      initial={shouldAnimate ? { opacity: 0, y: -4 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
      className={`inline-flex items-center rounded-full bg-surface-container/85 backdrop-blur-md border border-gold/40 text-gold font-mono tabular-nums glow-gold ${
        shouldAnimate ? "clock-ambient-glow" : ""
      } ${sizeStyles} ${className}`.trim()}
    >
      <Clock
        size={iconSize}
        strokeWidth={2}
        className="shrink-0 text-gold"
        aria-hidden="true"
      />
      <span className="inline-flex items-baseline whitespace-nowrap">
        {hasColon ? (
          <>
            <span>{beforeColon}</span>
            <span
              aria-hidden="true"
              className={shouldAnimate ? "clock-colon-tick inline-block" : "inline-block"}
            >
              :
            </span>
            <span>{afterColon}</span>
          </>
        ) : (
          <span>{timeText}</span>
        )}
      </span>
    </motion.div>
  );
}
