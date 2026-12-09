"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import type { ClassroomFeedbackKind } from "@/types";
import styles from "./ClassroomAtmosphere.module.css";

export interface ClassroomPuzzleOverlayProps {
  title: string;
  solved?: boolean;
  feedback: { message: string; kind: ClassroomFeedbackKind } | null;
  onClose: () => void;
  children: ReactNode;
}

function feedbackClasses(kind: ClassroomFeedbackKind): string {
  switch (kind) {
    case "success":
      return "border-emerald-400/60 bg-emerald-950/80 text-emerald-100";
    case "error":
      return "border-red-400/60 bg-red-950/80 text-red-100";
    case "warning":
      return "border-amber-400/60 bg-amber-950/80 text-amber-100";
    default:
      return "border-violet-400/50 bg-[#18102c]/85 text-violet-100";
  }
}

/**
 * Reusable fullscreen puzzle overlay matching the target gothic UI:
 * blurred classroom backdrop, always-visible header & controls, and zero
 * desktop viewport scrolling.
 */
export function ClassroomPuzzleOverlay({
  title,
  solved = false,
  feedback,
  onClose,
  children,
}: ClassroomPuzzleOverlayProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.985 }}
      animate={{
        opacity: 1,
        scale: 1,
        transition: { duration: 0.32, ease: [0.2, 0.75, 0.2, 1] },
      }}
      exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.2 } }}
      className={`absolute inset-0 z-30 flex flex-col justify-between overflow-x-hidden overflow-y-auto p-3 sm:p-5 lg:overflow-hidden ${styles.inspectionOverlay}`}
    >
      {/* Top Bar */}
      <div className="flex shrink-0 items-center justify-between gap-3">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#d4b16d]/65 bg-[#120d22]/95 px-3.5 text-xs font-semibold text-[#f6dfb2] shadow-md transition hover:border-violet-300 sm:text-sm"
        >
          <ArrowLeft size={15} />
          <span>Back to Classroom</span>
        </button>

        <h2 className="truncate text-center font-serif text-base font-semibold text-[#f7dca5] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] sm:text-xl">
          {title}
        </h2>

        <div className="flex min-w-[90px] justify-end">
          {solved && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/60 bg-emerald-950/80 px-2.5 py-1 text-xs font-semibold text-emerald-200">
              <CheckCircle2 size={14} className="text-emerald-400" />
              Solved
            </span>
          )}
        </div>
      </div>

      {/* Centered Responsive Puzzle Stage */}
      <div className="flex min-h-0 min-w-0 flex-1 items-center justify-center py-2">
        {children}
      </div>

      {/* Bottom Feedback Strip */}
      <div className="flex min-h-9 shrink-0 items-center justify-center">
        {feedback && (
          <p
            aria-live="polite"
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-center text-xs font-medium shadow-md sm:text-sm ${feedbackClasses(
              feedback.kind,
            )}`}
          >
            {feedback.kind === "success" && (
              <CheckCircle2 size={15} className="shrink-0 text-emerald-400" />
            )}
            <span>{feedback.message}</span>
          </p>
        )}
      </div>
    </motion.div>
  );
}
