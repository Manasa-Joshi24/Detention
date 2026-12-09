"use client";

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
  Shield,
  Sparkles,
  Trophy,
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
  const [displayedScore, setDisplayedScore] = useState(pointsEarned);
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

  const performanceLine =
    pointsEarned >= 100
      ? "Flawless midnight escape!"
      : pointsEarned >= 80
        ? "Great detective work!"
        : "You made it out intact!";

  return (
    <div className="fixed inset-0 z-40 h-dvh w-screen overflow-x-hidden overflow-y-auto bg-surface lg:overflow-hidden">
      {/* A soft extension fills ratio gaps while the original artwork stays whole. */}
      <div className="absolute inset-0 isolate">
        <Image
          src={backgroundSrc}
          alt=""
          aria-hidden="true"
          fill
          className="scale-105 object-cover blur-2xl brightness-50 opacity-60"
          priority
          quality={75}
        />
        <Image
          src={backgroundSrc}
          alt="Victory background"
          fill
          className="object-contain"
          priority
          quality={100}
        />
      </div>

      {/* Overlay gradient for readability */}
      <div className="absolute inset-0 bg-gradient-to-t from-surface/60 via-transparent to-transparent pointer-events-none" />

      {/* Main content container */}
      <div className="relative z-10 flex min-h-dvh w-full flex-col items-center justify-center overflow-y-auto px-3 py-4 sm:px-4 sm:py-5 lg:h-dvh lg:min-h-0 lg:overflow-hidden lg:px-6 lg:py-3">
        <div className="grid w-full max-w-[1600px] grid-cols-1 gap-x-4 gap-y-3 sm:gap-y-4 lg:h-full lg:min-h-0 lg:grid-cols-12 lg:items-center lg:gap-x-6 lg:gap-y-0">
          {/* Left side: Scoreboard */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: disableMotion ? 0 : 0.6, delay: disableMotion ? 0 : 0.2 }}
            className="min-w-0 lg:col-span-7 lg:col-start-1"
          >
            <article
              data-testid="level-completion-card"
              className="relative mx-auto w-full max-w-[min(100%,760px)]"
            >
              {/* Golden ornamental school crest */}
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: disableMotion ? 0 : 0.8, delay: disableMotion ? 0 : 0.4 }}
                className="mb-1.5 flex justify-center lg:mb-0.5"
              >
                <div className="relative flex h-10 w-10 items-center justify-center rounded-full border-4 border-gold/40 bg-gradient-to-br from-gold via-[#D4AF37] to-gold shadow-[0_0_40px_rgba(212,175,55,0.6)] sm:h-12 sm:w-12">
                  <Trophy className="h-5 w-5 text-surface" aria-hidden="true" />
                  <motion.div
                    animate={disableMotion ? {} : {
                      boxShadow: [
                        "0 0 40px rgba(212,175,55,0.6)",
                        "0 0 60px rgba(212,175,55,0.9)",
                        "0 0 40px rgba(212,175,55,0.6)",
                      ],
                    }}
                    transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                    className="absolute inset-0 rounded-full"
                  />
                </div>
              </motion.div>

              {/* Victory banner with royal purple fabric */}
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: disableMotion ? 0 : 0.6, delay: disableMotion ? 0 : 0.6 }}
                className="relative mb-2"
              >
                <div
                  className="relative border-y-2 border-gold/60 bg-gradient-to-r from-transparent via-[#6366F1]/95 to-transparent px-3 py-1.5 shadow-[0_0_30px_rgba(99,102,241,0.4)] sm:px-4"
                  style={{
                    clipPath: "polygon(2% 0%, 98% 0%, 100% 100%, 0% 100%)",
                  }}
                >
                  <div className="text-center">
                    {/* Room badge */}
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: disableMotion ? 0 : 0.8 }}
                      className="mb-1 flex flex-wrap items-center justify-center gap-2"
                    >
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-success/60 bg-success/20 px-2.5 py-1 font-label text-label-xs uppercase tracking-wider text-success shadow-[0_0_20px_rgba(34,197,94,0.3)] sm:text-label-sm">
                        <Shield size={14} aria-hidden="true" />
                        {roomBadge}
                      </span>
                      {isReviewMode && (
                        <span className="px-3 py-1 rounded-full bg-surface-container-high/80 text-on-surface-variant border border-outline-variant font-label text-label-sm">
                          Completed Summary
                        </span>
                      )}
                    </motion.div>

                    {/* Dynamic room title */}
                    <motion.h1
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: disableMotion ? 0 : 1 }}
                      className="mb-1 font-display text-2xl text-gold drop-shadow-[0_0_20px_rgba(212,175,55,0.8)] sm:text-3xl lg:text-3xl"
                      style={{ textShadow: "0 2px 8px rgba(0,0,0,0.9)" }}
                    >
                      {roomTitle}
                    </motion.h1>

                    <motion.p
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: disableMotion ? 0 : 1.2 }}
                      className="font-body text-body-md text-on-surface max-w-xl mx-auto"
                    >
                      {subtitle}
                    </motion.p>
                  </div>
                </div>
              </motion.div>

              {/* Large glowing earned score with golden laurels */}
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: disableMotion ? 0 : 0.8, delay: disableMotion ? 0 : 1.4 }}
                className="relative mb-2"
              >
                <div className="relative rounded-2xl border-2 border-gold/50 bg-gradient-to-br from-surface-container/95 via-surface-container-high/95 to-surface-container/95 p-2.5 shadow-[0_8px_32px_rgba(0,0,0,0.6),0_0_40px_rgba(212,175,55,0.3)] backdrop-blur-md sm:p-3">
                  {/* Ornamental corners */}
                  <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-gold rounded-tl-lg" />
                  <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-gold rounded-tr-lg" />
                  <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-gold rounded-bl-lg" />
                  <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-gold rounded-br-lg" />

                  <div className="text-center">
                    <span className="mb-1 block font-label text-label-sm uppercase tracking-widest text-on-surface-variant">
                      Points Earned
                    </span>
                    <div className="relative inline-block">
                      <motion.span
                        data-testid="completion-points-earned"
                        className="font-display text-5xl tabular-nums text-gold drop-shadow-[0_0_30px_rgba(212,175,55,1)] sm:text-6xl lg:text-6xl"
                        style={{ textShadow: "0 4px 12px rgba(0,0,0,0.9)" }}
                      >
                        {displayedScore}
                      </motion.span>
                      <span className="ml-1 font-display text-xl text-gold/60 sm:text-2xl lg:text-3xl">
                        / {maxRoomScore}
                      </span>
                    </div>
                    <p className="mt-1 font-body text-body-sm text-success">
                      {performanceLine}
                    </p>
                  </div>
                </div>
              </motion.div>

              {/* Horizontal score breakdown with icons */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: disableMotion ? 0 : 1.6 }}
                className="mb-2 rounded-xl border border-outline-variant/60 bg-surface-container/90 p-1.5 shadow-[0_4px_24px_rgba(0,0,0,0.5)] backdrop-blur-md sm:p-2"
                data-total-deduction={totalDeductionAmount}
              >
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 sm:gap-2">
                  {/* Base score */}
                  <div className="flex flex-col items-center rounded-lg border border-outline-variant/40 bg-surface-container-low/50 p-1 text-center sm:p-1.5">
                    <Sparkles size={16} className="mb-1 text-gold" aria-hidden="true" />
                    <span className="font-label text-label-xs text-on-surface-variant uppercase">
                      Base
                    </span>
                    <span className="font-mono text-mono-md text-on-surface tabular-nums">
                      {maxRoomScore}
                    </span>
                  </div>

                  {/* Wrong answers */}
                  <div className="flex flex-col items-center rounded-lg border border-outline-variant/40 bg-surface-container-low/50 p-1 text-center sm:p-1.5">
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
                  <div className="flex flex-col items-center rounded-lg border border-outline-variant/40 bg-surface-container-low/50 p-1 text-center sm:p-1.5">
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
                  <div className="flex flex-col items-center rounded-lg border border-outline-variant/40 bg-surface-container-low/50 p-1 text-center sm:p-1.5">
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
              </motion.div>

              {/* Cumulative score and progress bar */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: disableMotion ? 0 : 1.8 }}
                className="mb-2 rounded-xl border border-gold/40 bg-surface-container/90 p-2 shadow-[0_4px_24px_rgba(0,0,0,0.5),0_0_20px_rgba(212,175,55,0.2)] backdrop-blur-md"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="font-label text-label-sm uppercase tracking-wider text-on-surface">
                    Cumulative Campaign Score
                  </span>
                  <span
                    data-testid="completion-cumulative-score"
                    className="font-mono text-lg tabular-nums text-gold drop-shadow-[0_0_10px_rgba(212,175,55,0.8)] sm:text-xl"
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
              </motion.div>

              {/* Server sync / retry banner */}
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

              {/* Gothic navigation buttons */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: disableMotion ? 0 : 2 }}
                className="space-y-2"
              >
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="lg"
                    onClick={onReturnToMap}
                    leftIcon={<Map size={18} aria-hidden="true" />}
                    className="w-full bg-surface-container-high/90 hover:bg-surface-container-high border-2 border-outline-variant hover:border-primary transition-all duration-300 shadow-[0_4px_16px_rgba(0,0,0,0.6)] hover:shadow-[0_6px_24px_rgba(99,102,241,0.4)] backdrop-blur-sm"
                  >
                    Return to School Map
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    disabled={syncStatus === "submitting" || syncStatus === "error"}
                    onClick={() => {
                      if (completedLevel === "final") onContinueAdventure();
                      else playDoorTransition(completedLevel, completedLevel + 1, onContinueAdventure);
                    }}
                    rightIcon={<ArrowRight size={18} aria-hidden="true" />}
                    className="w-full bg-gradient-to-r from-gold via-[#D4AF37] to-gold hover:from-[#FFD700] hover:via-gold hover:to-[#FFD700] text-surface font-semibold border-2 border-gold/40 transition-all duration-300 shadow-[0_4px_16px_rgba(0,0,0,0.6),0_0_20px_rgba(212,175,55,0.4)] hover:shadow-[0_6px_24px_rgba(0,0,0,0.8),0_0_30px_rgba(212,175,55,0.6)] backdrop-blur-sm"
                  >
                    {syncStatus === "submitting" ? "Validating..." : continueButtonLabel}
                  </Button>
                </div>

                {onInspectReadOnly && (
                  <button
                    type="button"
                    onClick={onInspectReadOnly}
                    className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-lg font-label text-label-md text-on-surface-variant hover:text-on-surface bg-surface-container/60 hover:bg-surface-container border border-outline-variant hover:border-outline transition-all duration-300 cursor-pointer shadow-[0_2px_8px_rgba(0,0,0,0.4)] hover:shadow-[0_4px_16px_rgba(0,0,0,0.5)] backdrop-blur-sm"
                  >
                    <Eye size={18} aria-hidden="true" />
                    <span>{inspectReadOnlyLabel}</span>
                  </button>
                )}
              </motion.div>
            </article>
          </motion.div>

          {/* Right side: Reward notification near portal */}
          {(rewardBadgeText || nextRoomUnlockedLabel) && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: disableMotion ? 0 : 0.6, delay: disableMotion ? 0 : 2.2 }}
              className="min-w-0 lg:col-span-4 lg:col-start-9 lg:flex lg:max-w-md lg:flex-col lg:items-stretch lg:justify-self-end lg:gap-2 lg:self-end"
            >
              {/* Next room unlocked */}
              <div className="relative rounded-2xl border-2 border-primary/60 bg-gradient-to-br from-primary-container/95 via-primary/20 to-primary-container/95 p-3 shadow-[0_8px_32px_rgba(0,0,0,0.6),0_0_40px_rgba(99,102,241,0.3)] backdrop-blur-md sm:p-4">
                <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-primary rounded-tl-xl" />
                <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-primary rounded-tr-xl" />
                <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-primary rounded-bl-xl" />
                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-primary rounded-br-xl" />

                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-secondary shadow-[0_0_20px_rgba(99,102,241,0.6)] sm:h-10 sm:w-10">
                    <Sparkles size={20} className="text-gold" aria-hidden="true" />
                  </div>
                  <div className="flex-1">
                    <span className="mb-1 block font-label text-label-sm uppercase tracking-wider text-primary">
                      Next Room Unlocked
                    </span>
                    <p className="font-body text-body-sm leading-snug text-on-surface">
                      {nextRoomUnlockedLabel}
                    </p>
                  </div>
                </div>
              </div>

              {/* Reward badge */}
              {rewardBadgeText && (
                <div className="relative rounded-2xl border-2 border-gold/60 bg-gradient-to-br from-gold-container/95 via-gold/20 to-gold-container/95 p-3 shadow-[0_8px_32px_rgba(0,0,0,0.6),0_0_40px_rgba(212,175,55,0.3)] backdrop-blur-md sm:p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-gold to-[#D4AF37] shadow-[0_0_20px_rgba(212,175,55,0.6)] sm:h-10 sm:w-10">
                      <KeyRound size={20} className="text-surface" aria-hidden="true" />
                    </div>
                    <div className="flex-1">
                      <span className="mb-1 block font-label text-label-sm uppercase tracking-wider text-gold">
                        Reward Collected
                      </span>
                      <p className="font-body text-body-sm leading-snug text-on-gold-container">
                        {rewardBadgeText}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
