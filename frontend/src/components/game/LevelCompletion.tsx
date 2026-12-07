"use client";

import {
  ArrowRight,
  Clock,
  Eye,
  KeyRound,
  LockOpen,
  Map,
  Sparkles,
} from "lucide-react";
import { FadeIn } from "@/components/animations";
import { Button, ProgressIndicator } from "@/components/ui";
import { formatScoreDisplay } from "@/utils";

export interface LevelCompletionBreakdownRow {
  label: string;
  value: string;
  tone?: "neutral" | "gold" | "success" | "danger" | "warning";
}

export interface LevelCompletionProps {
  roomTitle: string;
  roomBadge: string;
  subtitle: string;
  pointsEarned: number;
  maxRoomScore?: number;
  wrongAnswersCount: number;
  wrongAnswerDeduction: number;
  hintsUsedCount: number;
  hintDeduction: number;
  primaryPenaltyLabel?: string;
  secondaryPenaltyLabel?: string;
  totalDeductionAmount?: number;
  extraBreakdownRows?: readonly LevelCompletionBreakdownRow[];
  summaryStatLabel?: string;
  summaryStatValue?: string;
  inspectReadOnlyLabel?: string;
  continueButtonLabel?: string;
  completionTimeFormatted: string;
  totalScore: number;
  maxTotalScore?: number;
  progressPercent: number;
  nextRoomUnlockedLabel: string;
  rewardBadgeText?: string;
  isReviewMode?: boolean;
  syncStatus?: "idle" | "submitting" | "synced" | "error";
  syncError?: string | null;
  onRetrySync?: () => void;
  onContinueAdventure: () => void;
  onReturnToMap: () => void;
  onInspectReadOnly?: () => void;
}

export function LevelCompletion({
  roomTitle,
  roomBadge,
  subtitle,
  pointsEarned,
  maxRoomScore = 100,
  wrongAnswersCount,
  wrongAnswerDeduction,
  hintsUsedCount,
  hintDeduction,
  primaryPenaltyLabel = "Wrong Answers",
  secondaryPenaltyLabel = "Hints Used",
  totalDeductionAmount,
  extraBreakdownRows,
  summaryStatLabel,
  summaryStatValue,
  inspectReadOnlyLabel = "Inspect Solved Classroom (Read-Only)",
  continueButtonLabel = "Continue Adventure",
  completionTimeFormatted,
  totalScore,
  maxTotalScore = 400,
  progressPercent,
  nextRoomUnlockedLabel,
  rewardBadgeText,
  isReviewMode = false,
  syncStatus = "idle",
  syncError = null,
  onRetrySync,
  onContinueAdventure,
  onReturnToMap,
  onInspectReadOnly,
}: LevelCompletionProps) {
  const performanceLine =
    pointsEarned >= 100
      ? "Flawless midnight escape!"
      : pointsEarned >= 80
        ? "Great detective work!"
        : "You made it out intact!";

  return (
    <div className="w-full max-w-2xl mx-auto">
      <FadeIn>
        <article
          data-testid="level-completion-card"
          className="rounded-xl bg-surface-container/92 backdrop-blur-md border border-success/50 p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg shadow-[0_0_48px_rgba(34,197,94,0.2)]"
        >
          {/* Header: Room Escaped */}
          <header className="flex flex-col items-center text-center gap-gutter-sm">
            <div className="w-16 h-16 rounded-full bg-success-container border-2 border-success flex items-center justify-center text-on-success-container shadow-[0_0_24px_rgba(34,197,94,0.35)]">
              <LockOpen size={30} aria-hidden="true" />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-gutter-xs">
              <span className="px-gutter-md py-gutter-xs rounded-full bg-success-container text-on-success-container border border-success/40 font-label text-label-sm uppercase tracking-wider">
                {roomBadge}
              </span>
              {isReviewMode && (
                <span className="px-gutter-sm py-gutter-xs rounded-full bg-surface-container-high text-on-surface-variant border border-outline-variant font-label text-label-sm">
                  Completed Summary
                </span>
              )}
            </div>

            <h1 className="font-display text-display-md-mobile sm:text-display-md text-on-surface">
              {roomTitle}
            </h1>

            <p className="font-body text-body-md text-on-surface-variant max-w-xl">
              {subtitle}
            </p>
          </header>

          {/* Points Earned & Score Breakdown */}
          <section
            aria-label="Room score breakdown"
            className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md"
          >
            <div className="rounded-lg bg-surface-container-low border border-gold/40 p-gutter-lg flex flex-col items-center justify-center text-center gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-wider">
                Points Earned
              </span>
              <span
                data-testid="completion-points-earned"
                className="font-mono text-mono-lg text-gold tabular-nums"
              >
                {pointsEarned} / {maxRoomScore}
              </span>
              <span className="font-body text-body-sm text-on-success-container">
                {performanceLine}
              </span>
            </div>

            <div className="rounded-lg bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface uppercase tracking-wider pb-1 border-b border-outline-variant">
                Score Breakdown
              </span>
              <div className="flex items-center justify-between font-body text-body-sm">
                <span className="text-on-surface-variant">Base Room Score</span>
                <span className="font-mono text-mono-sm text-on-surface tabular-nums">
                  {maxRoomScore}
                </span>
              </div>
              {summaryStatLabel && summaryStatValue && (
                <div className="flex items-center justify-between font-body text-body-sm">
                  <span className="text-on-surface-variant">
                    {summaryStatLabel}
                  </span>
                  <span className="font-mono text-mono-sm text-success tabular-nums">
                    {summaryStatValue}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between font-body text-body-sm">
                <span className="text-on-surface-variant">
                  {primaryPenaltyLabel} ({wrongAnswersCount})
                </span>
                <span
                  data-testid="completion-wrong-deduction"
                  className={`font-mono text-mono-sm tabular-nums ${
                    wrongAnswerDeduction > 0
                      ? "text-danger"
                      : "text-on-surface"
                  }`}
                >
                  {wrongAnswerDeduction > 0
                    ? `-${wrongAnswerDeduction}`
                    : "0"}
                </span>
              </div>
              <div className="flex items-center justify-between font-body text-body-sm">
                <span className="text-on-surface-variant">
                  {secondaryPenaltyLabel} ({hintsUsedCount})
                </span>
                <span
                  data-testid="completion-hint-deduction"
                  className={`font-mono text-mono-sm tabular-nums ${
                    hintDeduction > 0 ? "text-warning" : "text-on-surface"
                  }`}
                >
                  {hintDeduction > 0 ? `-${hintDeduction}` : "0"}
                </span>
              </div>
              {extraBreakdownRows?.map((row) => {
                const toneClass =
                  row.tone === "gold"
                    ? "text-gold"
                    : row.tone === "success"
                      ? "text-success"
                      : row.tone === "danger"
                        ? "text-danger"
                        : row.tone === "warning"
                          ? "text-warning"
                          : "text-on-surface";
                return (
                  <div
                    key={row.label}
                    className="flex items-center justify-between font-body text-body-sm"
                  >
                    <span className="text-on-surface-variant">{row.label}</span>
                    <span
                      className={`font-mono text-mono-sm tabular-nums ${toneClass}`}
                    >
                      {row.value}
                    </span>
                  </div>
                );
              })}
              {typeof totalDeductionAmount === "number" && (
                <div className="flex items-center justify-between font-body text-body-sm">
                  <span className="text-on-surface-variant">
                    Score Deductions
                  </span>
                  <span
                    data-testid="completion-total-deduction"
                    className={`font-mono text-mono-sm tabular-nums ${
                      totalDeductionAmount > 0
                        ? "text-danger"
                        : "text-on-surface"
                    }`}
                  >
                    {totalDeductionAmount > 0
                      ? `-${totalDeductionAmount}`
                      : "0"}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between font-body text-body-sm pt-1 border-t border-outline-variant/60">
                <span className="text-on-surface-variant inline-flex items-center gap-1">
                  <Clock size={14} aria-hidden="true" />
                  Completion Time
                </span>
                <span
                  data-testid="completion-time"
                  className="font-mono text-mono-sm text-on-surface tabular-nums"
                >
                  {completionTimeFormatted}
                </span>
              </div>
            </div>
          </section>

          {/* Cumulative Score & Overall Progress */}
          <section
            aria-label="Campaign score and escape progress"
            className="rounded-lg bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm"
          >
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-lg text-on-surface">
                Cumulative Score
              </span>
              <span
                data-testid="completion-cumulative-score"
                className="font-mono text-mono-md text-gold tabular-nums"
              >
                {formatScoreDisplay(totalScore, maxTotalScore)}
              </span>
            </div>

            <ProgressIndicator
              variant="bar"
              value={progressPercent}
              max={100}
              label="OVERALL ESCAPE PROGRESS"
              showPercentage
            />
          </section>

          {/* Next Room Unlocked & Reward Notification */}
          <div className="flex flex-col gap-gutter-sm">
            <div className="rounded-lg bg-primary-container/50 border border-primary/50 px-gutter-md py-gutter-sm flex items-center gap-gutter-md">
              <Sparkles
                size={22}
                className="text-gold shrink-0"
                aria-hidden="true"
              />
              <div className="flex flex-col">
                <span className="font-label text-label-sm text-on-primary-container">
                  Next Room Unlocked
                </span>
                <span className="font-body text-body-sm text-on-surface">
                  {nextRoomUnlockedLabel}
                </span>
              </div>
            </div>

            {rewardBadgeText && (
              <div className="rounded-lg bg-gold-container/40 border border-gold/40 px-gutter-md py-gutter-xs flex items-center gap-gutter-sm">
                <KeyRound
                  size={18}
                  className="text-gold shrink-0"
                  aria-hidden="true"
                />
                <span className="font-body text-body-sm text-on-gold-container">
                  {rewardBadgeText}
                </span>
              </div>
            )}
          </div>

          {/* Server Sync / Retry Banner */}
          {syncStatus === "submitting" && (
            <div
              role="status"
              className="rounded-lg bg-surface-container-high border border-primary/40 px-gutter-md py-gutter-sm font-body text-body-sm text-on-surface-variant"
            >
              Validating your escape score with the server...
            </div>
          )}

          {syncStatus === "error" && (
            <div
              role="alert"
              className="rounded-lg bg-danger-container/50 border border-danger/50 px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm"
            >
              <span className="font-body text-body-sm text-on-danger-container">
                {syncError ??
                  "Could not save your validated score due to a network error."}
              </span>
              {onRetrySync && (
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={onRetrySync}
                >
                  Retry Submission
                </Button>
              )}
            </div>
          )}

          {/* Actions */}
          <footer className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-gutter-md">
              <Button
                type="button"
                variant="secondary"
                size="lg"
                onClick={onReturnToMap}
                leftIcon={<Map size={18} aria-hidden="true" />}
                className="flex-1"
              >
                Return to School Map
              </Button>
              <Button
                type="button"
                variant="primary"
                size="lg"
                disabled={syncStatus === "submitting" || syncStatus === "error"}
                onClick={onContinueAdventure}
                rightIcon={<ArrowRight size={18} aria-hidden="true" />}
                className="flex-1"
              >
                {syncStatus === "submitting"
                  ? "Validating..."
                  : continueButtonLabel}
              </Button>
            </div>

            {onInspectReadOnly && (
              <button
                type="button"
                onClick={onInspectReadOnly}
                className="self-center inline-flex items-center gap-1.5 min-h-[40px] px-gutter-md rounded-md font-label text-label-sm text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
              >
                <Eye size={15} aria-hidden="true" />
                <span>{inspectReadOnlyLabel}</span>
              </button>
            )}
          </footer>
        </article>
      </FadeIn>
    </div>
  );
}
