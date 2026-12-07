"use client";

import { useEffect, type ReactNode } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Trophy,
  X,
  XCircle,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export type ToastVariant = "gold" | "primary" | "success" | "warning" | "danger";

export interface ToastProps {
  open: boolean;
  message: string;
  onDismiss?: () => void;
  variant?: ToastVariant;
  icon?: ReactNode;
  floating?: boolean;
  autoDismissMs?: number;
  dismissLabel?: string;
  className?: string;
}

const TOAST_BORDER_GLOW: Record<ToastVariant, string> = {
  gold: "border-gold/40 glow-gold",
  primary: "border-primary/40 glow-card",
  success: "border-success/40",
  warning: "border-warning/40",
  danger: "border-danger/40 glow-danger",
};

const TOAST_ICON_COLOR: Record<ToastVariant, string> = {
  gold: "text-gold",
  primary: "text-primary",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
};

function DefaultToastIcon({ variant }: { variant: ToastVariant }) {
  const colorClass = TOAST_ICON_COLOR[variant];
  switch (variant) {
    case "gold":
      return <Trophy size={20} className={colorClass} aria-hidden="true" />;
    case "success":
      return (
        <CheckCircle2 size={20} className={colorClass} aria-hidden="true" />
      );
    case "warning":
      return (
        <AlertTriangle size={20} className={colorClass} aria-hidden="true" />
      );
    case "danger":
      return <XCircle size={20} className={colorClass} aria-hidden="true" />;
    case "primary":
    default:
      return <Info size={20} className={colorClass} aria-hidden="true" />;
  }
}

export function Toast({
  open,
  message,
  onDismiss,
  variant = "gold",
  icon,
  floating = true,
  autoDismissMs,
  dismissLabel = "Dismiss notice",
  className = "",
}: ToastProps) {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!open || !autoDismissMs || !onDismiss) return;
    const timer = window.setTimeout(() => {
      onDismiss();
    }, autoDismissMs);
    return () => window.clearTimeout(timer);
  }, [open, autoDismissMs, onDismiss]);

  const positionClass = floating
    ? "fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-6 sm:right-6 z-50 sm:max-w-md"
    : "";

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role={variant === "danger" ? "alert" : "status"}
          aria-live={variant === "danger" ? "assertive" : "polite"}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
          transition={{
            duration: prefersReducedMotion ? 0 : 0.25,
            ease: [0.2, 0, 0, 1],
          }}
          className={[
            positionClass,
            "rounded-lg bg-surface-container/95 backdrop-blur-md border px-gutter-lg py-gutter-md flex items-center gap-gutter-md",
            TOAST_BORDER_GLOW[variant],
            className,
          ]
            .filter(Boolean)
            .join(" ")}
        >
          <span className="shrink-0 inline-flex items-center">
            {icon ?? <DefaultToastIcon variant={variant} />}
          </span>
          <span className="flex-1 font-body text-body-md text-on-surface">
            {message}
          </span>
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label={dismissLabel}
              className="w-9 h-9 min-w-[36px] min-h-[36px] rounded-md flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
            >
              <X size={18} aria-hidden="true" />
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
