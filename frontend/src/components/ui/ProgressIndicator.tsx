export interface ProgressIndicatorProps {
  variant?: "bar" | "steps";
  value?: number;
  max?: number;
  label?: string;
  showPercentage?: boolean;
  accent?: "primary" | "gold" | "success" | "warning" | "danger";
  totalSteps?: number;
  currentStep?: number;
  completedSteps?: number[];
  className?: string;
}

const ACCENT_FILL: Record<NonNullable<ProgressIndicatorProps["accent"]>, string> = {
  primary: "bg-primary",
  gold: "bg-gold",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
};

export function ProgressIndicator({
  variant = "bar",
  value = 0,
  max = 100,
  label,
  showPercentage = false,
  accent = "primary",
  totalSteps = 4,
  currentStep = 1,
  completedSteps = [],
  className = "",
}: ProgressIndicatorProps) {
  if (variant === "steps") {
    const steps = Array.from({ length: totalSteps }, (_, idx) => idx + 1);
    return (
      <div
        role="group"
        aria-label={label ?? `Step ${currentStep} of ${totalSteps}`}
        className={`flex items-center gap-gutter-sm ${className}`.trim()}
      >
        {steps.map((step) => {
          const isCompleted = completedSteps.includes(step);
          const isCurrent = step === currentStep;
          return (
            <span
              key={step}
              aria-current={isCurrent ? "step" : undefined}
              className={[
                "h-2 rounded-full transition-all duration-surface-enter ease-surface-enter",
                isCurrent
                  ? "w-8 bg-primary shadow-[0_0_12px_rgba(168,85,247,0.6)]"
                  : isCompleted
                    ? "w-4 bg-success"
                    : "w-3 bg-surface-container-high border border-outline-variant",
              ].join(" ")}
            />
          );
        })}
      </div>
    );
  }

  const safeMax = max > 0 ? max : 100;
  const clamped = Math.max(0, Math.min(value, safeMax));
  const percent = Math.round((clamped / safeMax) * 100);

  return (
    <div className={`flex flex-col gap-gutter-xs w-full ${className}`.trim()}>
      {(label || showPercentage) && (
        <div className="flex items-center justify-between gap-gutter-sm font-mono text-mono-sm tabular-nums">
          {label ? (
            <span className="text-on-surface-variant">{label}</span>
          ) : (
            <span />
          )}
          {showPercentage && (
            <span className="text-on-surface">{percent}%</span>
          )}
        </div>
      )}
      <div
        role="progressbar"
        aria-label={label ?? "Progress"}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="w-full h-2 rounded-full bg-surface-container-high overflow-hidden"
      >
        <div
          className={`h-full rounded-full transition-all duration-surface-enter ease-surface-enter ${ACCENT_FILL[accent]}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
