"use client";

import { motion, useReducedMotion } from "motion/react";
import { useGameStore } from "@/stores";

export interface LibraryGhostAvatarProps {
  mood?: "neutral" | "happy" | "warning";
}

export function LibraryGhostAvatar({
  mood = "neutral",
}: LibraryGhostAvatarProps) {
  const prefersReduced = useReducedMotion();
  const userReducedMotion = useGameStore(
    (state) => state.soundPreferences.reducedMotion,
  );
  const disableMotion = Boolean(prefersReduced || userReducedMotion);

  const auraClass =
    mood === "happy"
      ? "border-success/60 shadow-[0_0_24px_rgba(34,197,94,0.35)]"
      : mood === "warning"
        ? "border-danger/60 shadow-[0_0_24px_rgba(239,68,68,0.3)]"
        : "border-primary/60 shadow-[0_0_24px_rgba(168,85,247,0.35)]";

  return (
    <motion.div
      animate={disableMotion ? undefined : { y: [0, -5, 0] }}
      transition={
        disableMotion
          ? undefined
          : { duration: 3.2, repeat: Infinity, ease: "easeInOut" }
      }
      className={`w-14 h-14 rounded-full bg-surface-container-low border-2 ${auraClass} flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" className="w-10 h-10">
        <defs>
          <linearGradient id="ghostBody" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#F0DBFF" />
            <stop offset="100%" stopColor="#A855F7" stopOpacity="0.82" />
          </linearGradient>
        </defs>
        <path
          d="M 16 32 C 16 17, 48 17, 48 32 L 48 52 L 41 47 L 35 53 L 29 47 L 23 53 L 16 48 Z"
          fill="url(#ghostBody)"
        />
        <circle cx="26" cy="29" r="3" fill="#090814" />
        <circle cx="38" cy="29" r="3" fill="#090814" />
        {mood === "happy" ? (
          <path
            d="M 27 36 Q 32 41 37 36"
            fill="none"
            stroke="#090814"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        ) : mood === "warning" ? (
          <circle cx="32" cy="38" r="2.5" fill="#090814" />
        ) : (
          <path
            d="M 28 37 Q 32 39 36 37"
            fill="none"
            stroke="#090814"
            strokeWidth="2"
            strokeLinecap="round"
          />
        )}
      </svg>
    </motion.div>
  );
}
