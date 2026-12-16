"use client";

import type { ReactNode } from "react";
import styles from "./Victory.module.css";

import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import { motion } from "motion/react";
import Image from "next/image";
import {
  ArrowRight,
  Clock,
  Eye,
  KeyRound,
  Map,
  Search,

  Sparkles,

  Zap,
} from "lucide-react";
import { Button, ProgressIndicator } from "@/components/ui";
import { useDoorTransition } from "@/components/animations/DoorTransitionProvider";
import { formatScoreDisplay } from "@/utils";

export interface LevelCompletionBreakdownRow {
  label: string;
  value: string;
  tone?: "neutral" | "gold" | "success" | "danger" | "warning";
}

export interface LevelCompletionProps {
  completedLevel: 1 | 2 | 3 | 4 | "final";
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
  skipContinueTransition?: boolean;
  completionTimeFormatted: string;
  totalScore: number;
  maxTotalScore?: number;
  progressPercent: number;
  nextRoomUnlockedLabel: string;
  rewardBadgeText?: string;
  /** Replaces the room's victory artwork (e.g. a live layered scene the next transition starts from). */
  backdrop?: ReactNode;
  isReviewMode?: boolean;
  syncStatus?: "idle" | "submitting" | "synced" | "error";
  syncError?: string | null;
  onRetrySync?: () => void;
  onContinueAdventure: () => void;
  onReturnToMap: () => void;
  onInspectReadOnly?: () => void;
}

export function LevelCompletion({
  completedLevel,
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
  inspectReadOnlyLabel = "Inspect Solved Room (Read-Only)",
  continueButtonLabel = "Continue Adventure",
  skipContinueTransition = false,
  completionTimeFormatted,
  totalScore,
  maxTotalScore = 400,
  progressPercent,
  nextRoomUnlockedLabel,
  rewardBadgeText,
  backdrop,
  isReviewMode = false,
  syncStatus = "idle",
  syncError = null,
  onRetrySync,
  onContinueAdventure,
  onReturnToMap,
  onInspectReadOnly,
}: LevelCompletionProps) {
  const { playDoorTransition } = useDoorTransition();
  const osReducedMotion = useReducedMotion();
  const disableMotion = Boolean(osReducedMotion);

  // Background image based on completed level
  const backgroundMap: Record<typeof completedLevel, string> = {
    1: "/images/victory/victory-classroom-to-library.png",
    2: "/images/victory/victory-library-to-corridor.png",
    3: "/images/victory/victory-corridor-to-sciencelab.png",
    4: "/images/victory/victory-sciencelab-to-maingate.png",
    final: "/images/victory/victory-final-complete.png",
  };

  const backgroundSrc = backgroundMap[completedLevel];

  // Animated score count-up
  const [displayedScore, setDisplayedScore] = useState(0);
  useEffect(() => {
    if (disableMotion) {
      return;
    }
    let frame = 0;
    const duration = 1500; // 1.5s
    const fps = 60;
    const totalFrames = (duration / 1000) * fps;
    const increment = pointsEarned / totalFrames;

    const timer = setInterval(() => {
      frame++;
      if (frame >= totalFrames) {
        setDisplayedScore(pointsEarned);
        clearInterval(timer);
      } else {
        setDisplayedScore(Math.floor(frame * increment));
      }
    }, 1000 / fps);

    return () => clearInterval(timer);
  }, [pointsEarned, disableMotion]);

  return (
    <div className={styles.victory}>
      {backdrop ?? <Image src={backgroundSrc} alt="" fill sizes="100vw" priority className={styles.art}/>}
      <div aria-hidden="true" className={styles.light}/>
      <article className={styles.board} data-testid="level-completion-card" aria-label={subtitle}>
        <header className={styles.banner}>
          <svg className={styles.crest} viewBox="0 0 100 76" aria-hidden="true">
            <path fill="#68431d" stroke="#e8c783" d="m4 21 28 9-7-17 20 13 5-21 6 21 19-13-7 17 28-9-20 19-12 3H35L23 39Z"/>
            <path fill="#451e50" stroke="#e1b461" strokeWidth="3" d="M28 18Q41 19 50 11Q59 19 72 18V39Q71 55 50 68Q29 55 28 39Z"/>
            <text x="50" y="49" textAnchor="middle" fill="#ffe3a2" fontFamily="Georgia" fontSize="28">O</text>
          </svg>
          <h1>{roomTitle}</h1><span>{roomBadge}</span>
        </header>
        <div className={styles.score}><small>Score earned</small><strong className={styles.earned}><b data-testid="completion-points-earned">{disableMotion ? pointsEarned : displayedScore}</b> / {maxRoomScore}</strong></div>
        <section className={styles.glass} data-total-deduction={totalDeductionAmount}><div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 sm:gap-2">
                  {/* Base score */}
                  <div className="flex flex-col items-center border-r border-gold/20 last:border-0 p-1 text-center sm:p-1.5">
                    <Sparkles size={16} className="mb-1 text-gold" aria-hidden="true" />
                    <span className="font-label text-label-xs text-on-surface-variant uppercase">
                      Base
                    </span>
                    <span className="font-mono text-mono-md text-on-surface tabular-nums">
                      {maxRoomScore}
                    </span>
                  </div>

                  {/* Wrong answers */}
                  <div className="flex flex-col items-center border-r border-gold/20 last:border-0 p-1 text-center sm:p-1.5">
                    <Zap size={16} className="mb-1 text-danger" aria-hidden="true" />
                    <span className="font-label text-label-xs text-on-surface-variant uppercase">
                      {primaryPenaltyLabel}
                    </span>
                    <span
                      data-testid="completion-wrong-deduction"
                      data-count={wrongAnswersCount}
                      className={`font-mono text-mono-sm tabular-nums sm:text-mono-md ${
                        wrongAnswerDeduction > 0 ? "text-danger" : "text-on-surface"
                      }`}
                    >
                      {wrongAnswerDeduction > 0 ? `-${wrongAnswerDeduction}` : "0"}
                    </span>
                  </div>

                  {/* Hints used */}
                  <div className="flex flex-col items-center border-r border-gold/20 last:border-0 p-1 text-center sm:p-1.5">
                    <Search size={16} className="mb-1 text-warning" aria-hidden="true" />
                    <span className="font-label text-label-xs text-on-surface-variant uppercase">
                      {secondaryPenaltyLabel}
                    </span>
                    <span
                      data-testid="completion-hint-deduction"
                      data-count={hintsUsedCount}
                      className={`font-mono text-mono-sm tabular-nums sm:text-mono-md ${
                        hintDeduction > 0 ? "text-warning" : "text-on-surface"
                      }`}
                    >
                      {hintDeduction > 0 ? `-${hintDeduction}` : "0"}
                    </span>
                  </div>

                  {/* Completion time */}
                  <div className="flex flex-col items-center border-r border-gold/20 last:border-0 p-1 text-center sm:p-1.5">
                    <Clock size={16} className="mb-1 text-primary" aria-hidden="true" />
                    <span className="font-label text-label-xs text-on-surface-variant uppercase">
                      Time
                    </span>
                    <span
                      data-testid="completion-time"
                      className="font-mono text-mono-sm text-on-surface tabular-nums sm:text-mono-md"
                    >
                      {completionTimeFormatted}
                    </span>
                  </div>
                </div>

                {/* Extra breakdown rows */}
                {extraBreakdownRows && extraBreakdownRows.length > 0 && (
                  <div className="mt-2 space-y-1.5 border-t border-outline-variant/40 pt-2">
                    {extraBreakdownRows.map((row) => {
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
                          className="flex items-center justify-between font-body text-body-sm px-3"
                        >
                          <span className="text-on-surface-variant">{row.label}</span>
                          <span className={`font-mono text-mono-sm tabular-nums ${toneClass}`}>
                            {row.value}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {summaryStatLabel && summaryStatValue && (
                  <div className="mt-2 flex items-center justify-between border-t border-outline-variant/40 px-2 pt-2">
                    <span className="font-body text-body-sm text-on-surface-variant">
                      {summaryStatLabel}
                    </span>
                    <span className="font-mono text-mono-sm text-success tabular-nums">
                      {summaryStatValue}
                    </span>
                  </div>
                )}
                      </section>
        <div className={styles.progress}><span>Cumulative <b data-testid="completion-cumulative-score">{formatScoreDisplay(totalScore,maxTotalScore)}</b></span><ProgressIndicator variant="bar" value={progressPercent} max={100} label="Overall Escape Progress" showPercentage/></div>{/* Server sync / retry banner */}
              {syncStatus === "submitting" && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  role="status"
                  className="mb-1 rounded-lg border border-primary/40 bg-surface-container-high/90 px-3 py-1.5 font-body text-body-sm text-on-surface-variant shadow-lg backdrop-blur-sm"
                >
                  Validating your escape score with the server...
                </motion.div>
              )}

              {syncStatus === "error" && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  role="alert"
                  className="mb-1 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-danger/60 bg-danger-container/90 px-3 py-1.5 shadow-lg backdrop-blur-sm"
                >
                  <span className="font-body text-body-sm text-on-danger-container">
                    {syncError ?? "Could not save your validated score due to a network error."}
                  </span>
                  {onRetrySync && (
                    <Button type="button" variant="danger" size="sm" onClick={onRetrySync}>
                      Retry Submission
                    </Button>
                  )}
                </motion.div>
              )}

                    </article>
      <aside className={styles.rewards}>
        {nextRoomUnlockedLabel && completedLevel !== "final" && <p><Sparkles/><span><b>Next Room Unlocked</b>{nextRoomUnlockedLabel}</span></p>}
        {rewardBadgeText && <p><KeyRound/><span><b>Reward Collected</b>{rewardBadgeText}</span></p>}
      </aside>
      <nav className={styles.actions}>
        <button onClick={onReturnToMap}><Map/>Return to School Map</button>
        <button disabled={syncStatus === "submitting" || syncStatus === "error"} onClick={() => {
          if (completedLevel === "final" || skipContinueTransition) onContinueAdventure();
          else playDoorTransition(completedLevel, completedLevel + 1, onContinueAdventure);
        }}>{syncStatus === "submitting" ? "Validating..." : continueButtonLabel}<ArrowRight/></button>
        {onInspectReadOnly && <button onClick={onInspectReadOnly} aria-description={isReviewMode ? "Read-only inspection" : undefined}><Eye/>{inspectReadOnlyLabel}</button>}
      </nav>
    </div>
  );
}
