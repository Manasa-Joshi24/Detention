import type { HTMLAttributes } from "react";

export type CardVariant =
  | "default"
  | "elevated"
  | "low"
  | "interactive"
  | "gold"
  | "danger"
  | "success";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  padding?: "none" | "sm" | "md" | "lg";
}

const CARD_VARIANTS: Record<CardVariant, string> = {
  default: "bg-surface-container/85 border-outline-variant",
  elevated: "bg-surface-container/90 border-primary/40 glow-card",
  low: "bg-surface-container-low/85 border-outline-variant",
  interactive:
    "bg-surface-container/85 border-outline-variant hover:border-primary/60 hover:bg-surface-container-high/85 transition-colors duration-state-change ease-state-change",
  gold: "bg-surface-container/90 border-gold/40 glow-gold",
  danger: "bg-surface-container/90 border-danger/40 glow-danger",
  success: "bg-surface-container/90 border-success/40",
};

const CARD_PADDING: Record<NonNullable<CardProps["padding"]>, string> = {
  none: "p-0",
  sm: "p-gutter-md",
  md: "p-gutter-lg",
  lg: "p-gutter-xl",
};

export function Card({
  variant = "default",
  padding = "md",
  className = "",
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={[
        "rounded-lg border backdrop-blur-md text-on-surface",
        CARD_VARIANTS[variant],
        CARD_PADDING[padding],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  className = "",
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`flex items-start justify-between gap-gutter-md ${className}`.trim()}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardTitle({
  className = "",
  children,
  ...props
}: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={`font-headline text-headline-sm text-on-surface ${className}`.trim()}
      {...props}
    >
      {children}
    </h3>
  );
}

export function CardDescription({
  className = "",
  children,
  ...props
}: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={`font-body text-body-md text-on-surface-variant ${className}`.trim()}
      {...props}
    >
      {children}
    </p>
  );
}

export function CardContent({
  className = "",
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`flex flex-col gap-gutter-md ${className}`.trim()} {...props}>
      {children}
    </div>
  );
}

export function CardFooter({
  className = "",
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-outline-variant ${className}`.trim()}
      {...props}
    >
      {children}
    </div>
  );
}
