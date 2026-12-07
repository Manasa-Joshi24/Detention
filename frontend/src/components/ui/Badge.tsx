import type { HTMLAttributes, ReactNode } from "react";

export type BadgeVariant =
  | "gold"
  | "primary"
  | "success"
  | "warning"
  | "danger"
  | "neutral";

export type BadgeSize = "sm" | "md";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: BadgeSize;
  icon?: ReactNode;
  dot?: boolean;
  tabular?: boolean;
  uppercase?: boolean;
}

const BADGE_VARIANTS: Record<BadgeVariant, string> = {
  gold: "bg-surface-container/85 border-gold/40 text-gold glow-gold",
  primary:
    "bg-primary-container/90 border-primary/40 text-on-primary-container",
  success:
    "bg-success-container/90 border-success/40 text-on-success-container",
  warning:
    "bg-warning-container/90 border-warning/40 text-on-warning-container",
  danger: "bg-danger-container/90 border-danger/40 text-on-danger-container",
  neutral:
    "bg-surface-container/85 border-outline-variant text-on-surface-variant",
};

const DOT_COLORS: Record<BadgeVariant, string> = {
  gold: "bg-gold",
  primary: "bg-primary",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  neutral: "bg-on-surface-variant",
};

const BADGE_SIZES: Record<BadgeSize, string> = {
  sm: "px-gutter-sm py-gutter-xs text-label-sm gap-gutter-xs",
  md: "px-gutter-md py-gutter-xs text-label-lg gap-gutter-sm",
};

export function Badge({
  variant = "neutral",
  size = "sm",
  icon,
  dot = false,
  tabular = false,
  uppercase = false,
  className = "",
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={[
        "inline-flex items-center rounded-full border backdrop-blur-md font-label whitespace-nowrap",
        BADGE_VARIANTS[variant],
        BADGE_SIZES[size],
        tabular ? "font-mono tabular-nums" : "",
        uppercase ? "uppercase tracking-widest" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={`h-2 w-2 rounded-full shrink-0 ${DOT_COLORS[variant]}`}
        />
      )}
      {icon && <span className="inline-flex shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
}
