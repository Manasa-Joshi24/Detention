import { CheckCircle2, Lock, Sparkles, Unlock } from "lucide-react";
import type { RoomVisualState } from "@/types";

export interface LevelStatusBadgeProps {
  state: RoomVisualState;
  size?: "sm" | "md";
}

const STATE_CONFIG: Record<
  RoomVisualState,
  { label: string; className: string; Icon: typeof Lock }
> = {
  completed: {
    label: "Completed",
    className:
      "bg-success-container text-on-success-container border border-success/40",
    Icon: CheckCircle2,
  },
  active: {
    label: "Active",
    className:
      "bg-primary-container text-on-primary-container border border-primary/50",
    Icon: Sparkles,
  },
  unlocked: {
    label: "Unlocked",
    className:
      "bg-secondary-container text-on-secondary-container border border-secondary/40",
    Icon: Unlock,
  },
  locked: {
    label: "Locked",
    className:
      "bg-surface-container-high text-on-surface-variant border border-outline-variant",
    Icon: Lock,
  },
};

export function LevelStatusBadge({
  state,
  size = "sm",
}: LevelStatusBadgeProps) {
  const { label, className, Icon } = STATE_CONFIG[state];
  const paddingClass =
    size === "sm" ? "px-gutter-sm py-0.5 text-label-sm" : "px-gutter-md py-gutter-xs text-label-sm";

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-label whitespace-nowrap ${paddingClass} ${className}`}
    >
      <Icon size={12} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
