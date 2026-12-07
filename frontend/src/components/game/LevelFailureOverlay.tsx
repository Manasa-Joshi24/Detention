"use client";

import {
  BatteryWarning,
  BellRing,
  HelpCircle,
  Info,
  Map,
  RefreshCw,
  RotateCw,
  Skull,
} from "lucide-react";
import { FadeIn } from "@/components/animations";
import { Button } from "@/components/ui";

export type FailureIconKind = "noise" | "energy" | "monster" | "rotations";

export interface LevelFailureOverlayProps {
  iconKind: FailureIconKind;
  badgeText: string;
  title: string;
  description: string;
  penaltySummary?: string;
  preservationNote?: string;
  onRetryLevel: () => void;
  onViewInstructions?: () => void;
  onReturnToMap: () => void;
}

function FailureEmblem({ iconKind }: { iconKind: FailureIconKind }) {
  switch (iconKind) {
    case "energy":
      return <BatteryWarning size={30} aria-hidden="true" />;
    case "rotations":
      return <RotateCw size={30} aria-hidden="true" />;
    case "monster":
      return <Skull size={30} aria-hidden="true" />;
    case "noise":
    default:
      return <BellRing size={30} aria-hidden="true" />;
  }
}

export function LevelFailureOverlay({
  iconKind,
  badgeText,
  title,
  description,
  penaltySummary = "Score Penalty: -10 Points",
  preservationNote = "Your previously completed room scores and keys stay safely saved. Retry this room from its start.",
  onRetryLevel,
  onViewInstructions,
  onReturnToMap,
}: LevelFailureOverlayProps) {
  return (
    <div className="w-full max-w-xl mx-auto">
      <FadeIn>
        <article
          role="alert"
          data-testid="level-failure-card"
          className="rounded-xl bg-surface-container/92 backdrop-blur-md border border-danger/55 p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg shadow-[0_0_48px_rgba(239,68,68,0.22)]"
        >
          <header className="flex flex-col items-center text-center gap-gutter-sm">
            <div className="w-16 h-16 rounded-full bg-danger-container border-2 border-danger flex items-center justify-center text-on-danger-container shadow-[0_0_24px_rgba(239,68,68,0.3)]">
              <FailureEmblem iconKind={iconKind} />
            </div>

            <span
              data-testid="failure-badge"
              className="px-gutter-md py-gutter-xs rounded-full bg-danger-container text-on-danger-container border border-danger/40 font-label text-label-sm uppercase tracking-wider"
            >
              {badgeText}
            </span>

            <h1 className="font-display text-display-md-mobile sm:text-display-md text-on-surface">
              {title}
            </h1>

            <p className="font-body text-body-md text-on-surface-variant text-pretty max-w-lg">
              {description}
            </p>
          </header>

          {/* Score Penalty & Progress Preservation Notice */}
          <section className="rounded-lg bg-surface-container-low border border-warning/40 p-gutter-md flex items-start gap-gutter-md">
            <Info
              size={22}
              className="text-warning shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="flex flex-col gap-0.5">
              <span className="font-label text-label-lg text-on-surface">
                {penaltySummary}
              </span>
              <p className="font-body text-body-sm text-on-surface-variant">
                {preservationNote}
              </p>
            </div>
          </section>

          {/* Actions */}
          <footer className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-gutter-md">
              <Button
                type="button"
                variant="primary"
                size="lg"
                data-testid="retry-level-btn"
                onClick={onRetryLevel}
                leftIcon={<RefreshCw size={18} aria-hidden="true" />}
                className="flex-1"
              >
                Retry Level
              </Button>

              <Button
                type="button"
                variant="secondary"
                size="lg"
                onClick={onReturnToMap}
                leftIcon={<Map size={18} aria-hidden="true" />}
                className="flex-1"
              >
                Return to Map
              </Button>
            </div>

            {onViewInstructions && (
              <button
                type="button"
                onClick={onViewInstructions}
                className="self-center inline-flex items-center gap-1.5 min-h-[44px] px-gutter-md rounded-md font-label text-label-sm text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
              >
                <HelpCircle size={16} aria-hidden="true" />
                <span>View Instructions</span>
              </button>
            )}
          </footer>
        </article>
      </FadeIn>
    </div>
  );
}
