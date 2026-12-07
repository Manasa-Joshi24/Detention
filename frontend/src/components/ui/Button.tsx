"use client";

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "utility"
  | "ghost"
  | "gold"
  | "danger";

export type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonStyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  pill?: boolean;
  fullWidth?: boolean;
  className?: string;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-on-primary glow-primary hover:bg-on-primary-container active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-gold",
  secondary:
    "bg-surface-container/85 backdrop-blur-md text-on-surface border border-primary/50 hover:border-primary hover:bg-surface-container-high focus-visible:ring-2 focus-visible:ring-primary",
  utility:
    "bg-surface-container-low/80 backdrop-blur-md text-on-surface-variant hover:text-on-surface border border-outline-variant hover:border-secondary focus-visible:ring-2 focus-visible:ring-secondary",
  ghost:
    "bg-transparent text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high/70 focus-visible:ring-2 focus-visible:ring-primary",
  gold:
    "bg-gold text-on-gold glow-gold hover:bg-on-gold-container active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-primary",
  danger:
    "bg-danger text-on-danger glow-danger hover:bg-on-danger-container active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-warning",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-[44px] px-gutter-md py-gutter-xs text-label-sm gap-gutter-xs",
  md: "min-h-[44px] px-gutter-lg py-gutter-sm text-label-lg gap-gutter-sm",
  lg: "min-h-[48px] sm:min-h-[52px] px-gutter-xl py-gutter-sm text-label-lg gap-gutter-sm",
  icon: "w-11 h-11 min-w-[44px] min-h-[44px] p-0 justify-center",
};

export function buttonVariants({
  variant = "primary",
  size = "md",
  pill = false,
  fullWidth = false,
  className = "",
}: ButtonStyleOptions = {}): string {
  const radiusClass = pill || size === "icon" && variant === "utility" ? "rounded-full" : "rounded-md";
  const widthClass = fullWidth ? "w-full" : "";

  return [
    "inline-flex items-center justify-center font-label select-none whitespace-nowrap",
    "transition-colors duration-state-change ease-state-change",
    "focus-visible:outline-none disabled:opacity-50 disabled:pointer-events-none cursor-pointer",
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    radiusClass,
    widthClass,
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  pill?: boolean;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "primary",
      size = "md",
      pill = false,
      fullWidth = false,
      leftIcon,
      rightIcon,
      loading = false,
      disabled,
      type = "button",
      className = "",
      children,
      ...props
    },
    ref
  ) {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        className={buttonVariants({ variant, size, pill, fullWidth, className })}
        {...props}
      >
        {loading ? (
          <span
            aria-hidden="true"
            className="h-4 w-4 rounded-full border-2 border-current border-t-transparent animate-spin shrink-0"
          />
        ) : (
          leftIcon && <span className="inline-flex shrink-0">{leftIcon}</span>
        )}
        {children}
        {rightIcon && !loading && (
          <span className="inline-flex shrink-0">{rightIcon}</span>
        )}
      </button>
    );
  }
);
