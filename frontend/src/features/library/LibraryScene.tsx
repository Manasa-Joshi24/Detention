"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  DoorOpen,
  EyeOff,
  Lock,
  LockOpen,
  PauseCircle,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Timer,
  Trash2,
  Undo2,
} from "lucide-react";
import { FadeIn } from "@/components/animations";
import { GameHud, LevelCompletion } from "@/components/game";
import { StageContainer } from "@/components/layout";
import { Badge, Button, Card, ProgressIndicator } from "@/components/ui";
import {
  LIBRARY_NARRATIVE,
  LIBRARY_ROUND_CONFIGS,
  LIBRARY_SYMBOLS,
  LIBRARY_SYMBOL_BY_ID,
  LIBRARY_TOTAL_ROUNDS,
} from "@/data";
import {
  calculateLibraryScore,
  formatElapsedTime,
  formatRemainingSeconds,
  getLibraryRoundConfig,
  getRemainingSecondsCount,
} from "@/engine";
import { useHydrated } from "@/hooks";
import { audioService } from "@/services";
import { useGameStore } from "@/stores";
import type {
  LibraryActionResult,
  LibraryFeedbackKind,
  LibrarySymbolId,
} from "@/types";
import { getCompletionPercentage } from "@/utils";
import { LibraryBackdrop } from "./LibraryBackdrop";
import { LibraryGhostAvatar } from "./LibraryGhostAvatar";
import { LibrarySymbolGlyph } from "./LibrarySymbolGlyph";

function getStateBadgeText(challengeState: string): string {
  switch (challengeState) {
    case "INTRODUCTION":
      return "Ghost Encounter";
    case "READY":
      return "Get Ready";
    case "SHOW_SEQUENCE":
      return "Memorise Sequence";
    case "PLAYER_INPUT":
      return "Repeat Sequence";
    case "VALIDATING":
      return "Checking...";
    case "ROUND_SUCCESS":
      return "Round Cleared";
    case "ROUND_FAILED":
      return "Trial Failed";
    case "PAUSED":
      return "Paused";
    case "LEVEL_COMPLETE":
      return "Library Escaped";
    default:
      return challengeState;
  }
}

function getFeedbackClasses(kind: LibraryFeedbackKind): string {
  switch (kind) {
    case "success":
      return "border-success/50 bg-success-container/80 text-on-success-container";
    case "error":
      return "border-danger/50 bg-danger-container/80 text-on-danger-container";
    case "warning":
      return "border-gold/50 bg-gold-container/70 text-on-gold-container";
    case "info":
      return "border-primary/40 bg-primary-container/50 text-on-surface";
  }
}

export function LibraryScene() {
  const router = useRouter();
  const hydrated = useHydrated();
  const prefersReduced = useReducedMotion();

  const library = useGameStore((state) => state.library);
  const completedLevels = useGameStore((state) => state.completedLevels);
  const levelSyncStatus = useGameStore((state) => state.levelSyncStatus[2]);
  const levelSyncError = useGameStore((state) => state.levelSyncErrors[2]);
  const syncLevelCompletionAction = useGameStore(
    (state) => state.syncLevelCompletionAction,
  );
  const levelScores = useGameStore((state) => state.levelScores);
  const totalScore = useGameStore((state) => state.totalScore);
  const userReducedMotion = useGameStore(
    (state) => state.soundPreferences.reducedMotion,
  );

  const enterLibraryAction = useGameStore((state) => state.enterLibraryAction);
  const reconcileLibraryClockAction = useGameStore(
    (state) => state.reconcileLibraryClockAction,
  );
  const beginLibraryChallengeAction = useGameStore(
    (state) => state.beginLibraryChallengeAction,
  );
  const replayLibraryIntroAction = useGameStore(
    (state) => state.replayLibraryIntroAction,
  );
  const appendLibrarySymbolAction = useGameStore(
    (state) => state.appendLibrarySymbolAction,
  );
  const undoLibrarySymbolAction = useGameStore(
    (state) => state.undoLibrarySymbolAction,
  );
  const clearLibraryInputAction = useGameStore(
    (state) => state.clearLibraryInputAction,
  );
  const submitLibrarySequenceAction = useGameStore(
    (state) => state.submitLibrarySequenceAction,
  );
  const continueLibraryRoundAction = useGameStore(
    (state) => state.continueLibraryRoundAction,
  );
  const retryLibraryRoundAction = useGameStore(
    (state) => state.retryLibraryRoundAction,
  );
  const pauseLibraryChallengeAction = useGameStore(
    (state) => state.pauseLibraryChallengeAction,
  );
  const resumeLibraryChallengeAction = useGameStore(
    (state) => state.resumeLibraryChallengeAction,
  );
  const completeLibraryDoorExitAction = useGameStore(
    (state) => state.completeLibraryDoorExitAction,
  );

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [feedbackKind, setFeedbackKind] =
    useState<LibraryFeedbackKind>("info");
  const [inspectReadOnlyRoom, setInspectReadOnlyRoom] = useState(false);

  const lastIlluminatedStepRef = useRef<string | null>(null);
  const lastUrgentTickRef = useRef<string | null>(null);
  const prevStateRef = useRef<string>(library.challengeState);
  const disableMotion = Boolean(prefersReduced || userReducedMotion);

  useEffect(() => {
    if (!hydrated) return;
    enterLibraryAction();
  }, [hydrated, enterLibraryAction]);

  useEffect(() => {
    if (!hydrated || library.completed) return;

    const tick = () => {
      const currentNow = Date.now();
      setNowMs(currentNow);
      reconcileLibraryClockAction();
    };

    const intervalId = window.setInterval(tick, 150);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        tick();
      }
    };

    window.addEventListener("focus", tick);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", tick);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [hydrated, library.completed, reconcileLibraryClockAction]);

  // Play timeout error cue cleanly when timer reconciliation transitions to ROUND_FAILED
  useEffect(() => {
    if (
      prevStateRef.current !== "ROUND_FAILED" &&
      library.challengeState === "ROUND_FAILED" &&
      library.lastFailureReason === "answer_timeout"
    ) {
      audioService.playSfx("error");
    }
    prevStateRef.current = library.challengeState;
  }, [library.challengeState, library.lastFailureReason]);

  const roundConfig = getLibraryRoundConfig(library.currentRound);

  // Determine sequential symbol illumination step during SHOW_SEQUENCE
  let illuminatedIndex = -1;
  if (
    library.challengeState === "SHOW_SEQUENCE" &&
    library.readyDeadline !== null &&
    library.currentSequence.length > 0
  ) {
    const totalRevealMs = roundConfig.memoriseSeconds * 1000;
    const stepMs = totalRevealMs / library.currentSequence.length;
    const elapsedReveal = Math.max(0, nowMs - library.readyDeadline);
    illuminatedIndex = Math.min(
      library.currentSequence.length - 1,
      Math.floor(elapsedReveal / stepMs),
    );
  }

  useEffect(() => {
    if (
      library.challengeState === "SHOW_SEQUENCE" &&
      illuminatedIndex >= 0 &&
      library.attemptId
    ) {
      const key = `${library.attemptId}:${illuminatedIndex}`;
      if (lastIlluminatedStepRef.current !== key) {
        lastIlluminatedStepRef.current = key;
        audioService.playSfx("illuminate");
      }
    }
  }, [library.challengeState, library.attemptId, illuminatedIndex]);

  const answerSecondsLeft =
    library.challengeState === "PLAYER_INPUT"
      ? getRemainingSecondsCount(library.answerDeadline, nowMs)
      : 0;

  useEffect(() => {
    if (
      library.challengeState === "PLAYER_INPUT" &&
      library.attemptId &&
      answerSecondsLeft > 0 &&
      answerSecondsLeft <= 5
    ) {
      const key = `${library.attemptId}:${answerSecondsLeft}`;
      if (lastUrgentTickRef.current !== key) {
        lastUrgentTickRef.current = key;
        audioService.playSfx("countdown");
      }
    }
  }, [library.challengeState, library.attemptId, answerSecondsLeft]);

  const applyResult = useCallback((result: LibraryActionResult) => {
    setFeedbackMessage(result.message);
    setFeedbackKind(result.feedbackKind);
  }, []);

  const handleBeginChallenge = useCallback(() => {
    audioService.playSfx("click");
    setNowMs(Date.now());
    const result = beginLibraryChallengeAction();
    applyResult(result);
  }, [beginLibraryChallengeAction, applyResult]);

  const handleSelectSymbol = useCallback(
    (symbolId: LibrarySymbolId) => {
      const result = appendLibrarySymbolAction(symbolId);
      applyResult(result);
      audioService.playSfx(result.ok ? "select" : "error");
    },
    [appendLibrarySymbolAction, applyResult],
  );

  const handleUndoSymbol = useCallback(() => {
    audioService.playSfx("click");
    const result = undoLibrarySymbolAction();
    applyResult(result);
  }, [undoLibrarySymbolAction, applyResult]);

  const handleClearInput = useCallback(() => {
    audioService.playSfx("click");
    const result = clearLibraryInputAction();
    applyResult(result);
  }, [clearLibraryInputAction, applyResult]);

  const handleSubmitSequence = useCallback(() => {
    const result = submitLibrarySequenceAction();
    applyResult(result);
    if (result.ok) {
      audioService.playSfx(
        result.state.doorUnlocked ? "unlock" : "correct",
      );
    } else {
      audioService.playSfx("error");
    }
  }, [submitLibrarySequenceAction, applyResult]);

  const handleContinueRound = useCallback(() => {
    audioService.playSfx("click");
    setNowMs(Date.now());
    const result = continueLibraryRoundAction();
    applyResult(result);
  }, [continueLibraryRoundAction, applyResult]);

  const handleRetryRound = useCallback(() => {
    audioService.playSfx("click");
    setNowMs(Date.now());
    const result = retryLibraryRoundAction();
    applyResult(result);
  }, [retryLibraryRoundAction, applyResult]);

  const handleExitLibraryDoor = useCallback(() => {
    const result = completeLibraryDoorExitAction();
    applyResult(result);
    if (result.ok) {
      audioService.playSfx("victory");
      setInspectReadOnlyRoom(false);
    } else {
      audioService.playSfx("error");
    }
  }, [completeLibraryDoorExitAction, applyResult]);

  const handlePauseOverlayChange = useCallback(
    (isOpen: boolean) => {
      if (isOpen) {
        pauseLibraryChallengeAction();
      } else {
        setNowMs(Date.now());
        resumeLibraryChallengeAction();
      }
    },
    [pauseLibraryChallengeAction, resumeLibraryChallengeAction],
  );

  // Keyboard shortcuts during PLAYER_INPUT (1-6 select symbols, Backspace undo)
  useEffect(() => {
    if (library.challengeState !== "PLAYER_INPUT") return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.key >= "1" && event.key <= "6") {
        const idx = Number(event.key) - 1;
        const symbol = LIBRARY_SYMBOLS[idx];
        if (symbol) {
          event.preventDefault();
          handleSelectSymbol(symbol.id);
        }
      } else if (event.key === "Backspace") {
        event.preventDefault();
        handleUndoSymbol();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [library.challengeState, handleSelectSymbol, handleUndoSymbol]);

  const estimatedRoomScore = calculateLibraryScore(
    library.incorrectAttempts,
    library.timeoutCount,
  );
  const recordedRoomScore = completedLevels.includes(2)
    ? levelScores[2]
    : estimatedRoomScore;
  const elapsedTimeText = formatElapsedTime(
    library.startedAt,
    library.completed ? library.completedAt : nowMs,
  );

  // Active phase countdown telemetry
  let countdownLabel: string | undefined;
  let countdownValue: string | undefined;
  let countdownUrgent = false;

  if (library.challengeState === "READY" && library.readyDeadline) {
    countdownLabel = "Get Ready";
    countdownValue = `${getRemainingSecondsCount(library.readyDeadline, nowMs)}s`;
  } else if (
    library.challengeState === "SHOW_SEQUENCE" &&
    library.revealDeadline
  ) {
    countdownLabel = "Memorise";
    countdownValue = `${getRemainingSecondsCount(library.revealDeadline, nowMs)}s`;
  } else if (
    library.challengeState === "PLAYER_INPUT" &&
    library.answerDeadline
  ) {
    countdownLabel = "Answer Timer";
    countdownValue = formatRemainingSeconds(library.answerDeadline, nowMs);
    countdownUrgent = answerSecondsLeft <= 5;
  } else if (library.challengeState === "PAUSED" && library.answerDeadline) {
    countdownLabel = "Paused Deadline";
    countdownValue = formatRemainingSeconds(library.answerDeadline, nowMs);
    countdownUrgent = true;
  }

  const hudTelemetry = {
    roomNumber: 2 as const,
    roomName: "The Library",
    roomScoreEstimate: recordedRoomScore,
    roomMaxScore: 100,
    objectiveLabel: "Round",
    objectiveValue: `${library.currentRound} / ${LIBRARY_TOTAL_ROUNDS}`,
    elapsedTimeText,
    countdownLabel,
    countdownValue,
    countdownUrgent,
    isRoomCompleted: library.completed,
  };

  if (library.completed && !inspectReadOnlyRoom) {
    const incorrectDeduction = library.incorrectAttempts * 10;
    const timeoutDeduction = library.timeoutCount * 10;
    const totalDeduction = incorrectDeduction + timeoutDeduction;
    const progressPercent = getCompletionPercentage(completedLevels);

    return (
      <StageContainer
        scrimVariant="solid"
        showFog={false}
        header={
          <GameHud
            subtitle="Room 2 • The Haunted Library Cleared"
            showReturnToMapInSettings
            showReturnToMapButton
            gameplayTelemetry={hudTelemetry}
          />
        }
        mainClassName="px-gutter-md md:px-gutter-xl py-gutter-lg md:py-gutter-xl justify-center"
      >
        <LevelCompletion
          completedLevel={2}
          roomTitle="LIBRARY ESCAPED!"
          roomBadge="Room 2 of 4 Cleared"
          subtitle="You remembered all three forgotten glyph sequences for the Library Ghost, claimed the Library Pass, and unlocked the Forbidden Corridor."
          pointsEarned={recordedRoomScore}
          summaryStatLabel="Rounds Completed"
          summaryStatValue={`${library.completedRounds.length} / ${LIBRARY_TOTAL_ROUNDS}`}
          wrongAnswersCount={library.incorrectAttempts}
          wrongAnswerDeduction={incorrectDeduction}
          primaryPenaltyLabel="Incorrect Attempts"
          hintsUsedCount={library.timeoutCount}
          hintDeduction={timeoutDeduction}
          secondaryPenaltyLabel="Timeouts"
          totalDeductionAmount={totalDeduction}
          completionTimeFormatted={elapsedTimeText}
          totalScore={totalScore}
          progressPercent={progressPercent}
          nextRoomUnlockedLabel="Level 3: The Forbidden Corridor is now unlocked on the school map."
          rewardBadgeText="Library Pass stored in your persistent inventory."
          inspectReadOnlyLabel="Inspect Solved Library (Read-Only)"
          isReviewMode={completedLevels.includes(2)}
          syncStatus={levelSyncStatus}
          syncError={levelSyncError}
          onRetrySync={() => void syncLevelCompletionAction(2)}
          onContinueAdventure={() => {
            audioService.playSfx("click");
            router.push("/game/corridor");
          }}
          onReturnToMap={() => {
            audioService.playSfx("click");
            router.push("/map");
          }}
          onInspectReadOnly={() => {
            audioService.playSfx("click");
            setInspectReadOnlyRoom(true);
          }}
        />
      </StageContainer>
    );
  }

  const readySecondsLeft = getRemainingSecondsCount(library.readyDeadline, nowMs);
  const revealSecondsLeft = getRemainingSecondsCount(
    library.revealDeadline,
    nowMs,
  );
  const inputEnabled =
    !library.completed && library.challengeState === "PLAYER_INPUT";
  const canSubmit =
    inputEnabled && library.playerInput.length === roundConfig.sequenceLength;

  const ghostMood =
    library.challengeState === "ROUND_SUCCESS" || library.doorUnlocked
      ? "happy"
      : library.challengeState === "ROUND_FAILED"
        ? "warning"
        : "neutral";

  const canReplayIntro =
    !library.completed &&
    (library.challengeState === "ROUND_SUCCESS" ||
      library.challengeState === "ROUND_FAILED");

  return (
    <StageContainer
      scrimVariant="subtle"
      showFog={false}
      header={
        <GameHud
          subtitle="Room 2 • The Haunted Library"
          showReturnToMapInSettings
          showReturnToMapButton
          gameplayTelemetry={hudTelemetry}
          onPauseOverlayChange={handlePauseOverlayChange}
        />
      }
      mainClassName="relative flex-1 w-full overflow-hidden flex flex-col justify-between"
    >
      {/* Library SVG Backdrop */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none opacity-45"
      >
        <LibraryBackdrop doorUnlocked={library.doorUnlocked} />
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-surface via-surface/75 to-surface/55 pointer-events-none"
      />

      <div className="relative z-10 max-w-6xl w-full mx-auto px-gutter-md md:px-gutter-lg py-gutter-md md:py-gutter-lg flex-1 flex flex-col gap-gutter-md">
        {library.completed && inspectReadOnlyRoom && (
          <div className="rounded-lg bg-success-container/60 border border-success/50 px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-sm text-on-success-container">
              Viewing <strong>Room 2: The Library</strong> in read-only
              completed mode. No duplicate points can be earned.
            </span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setInspectReadOnlyRoom(false)}
              leftIcon={<ArrowLeft size={15} aria-hidden="true" />}
            >
              Back to Escape Summary
            </Button>
          </div>
        )}

        {/* Top Bar: Round Indicators, State Pill, Replay & Exit Door */}
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span className="px-gutter-md py-gutter-xs rounded-full bg-surface-container/90 backdrop-blur-md border border-primary/40 font-mono text-mono-sm text-on-primary-container tabular-nums">
              ROUND {library.currentRound} / {LIBRARY_TOTAL_ROUNDS}
            </span>

            <span
              data-testid="library-state-pill"
              className="px-gutter-md py-gutter-xs rounded-full bg-primary-container text-on-primary-container border border-primary/50 font-label text-label-sm"
            >
              State: {getStateBadgeText(library.challengeState)}
            </span>

            {/* Completed Round Dots */}
            <div
              aria-label="Completed rounds progress"
              className="flex items-center gap-1.5 px-gutter-sm py-1 rounded-full bg-surface-container/85 border border-outline-variant"
            >
              {LIBRARY_ROUND_CONFIGS.map((cfg) => {
                const done = library.completedRounds.includes(cfg.round);
                const active =
                  library.currentRound === cfg.round && !library.completed;
                return (
                  <span
                    key={cfg.round}
                    title={`Round ${cfg.round} (${cfg.sequenceLength} symbols)`}
                    className={`w-6 h-6 rounded-full font-mono text-mono-sm flex items-center justify-center ${
                      done
                        ? "bg-success text-on-success"
                        : active
                          ? "bg-primary text-on-primary"
                          : "bg-surface-container-high text-on-surface-variant"
                    }`}
                  >
                    {done ? "✓" : cfg.round}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            {canReplayIntro && (
              <button
                type="button"
                onClick={() => {
                  audioService.playSfx("click");
                  replayLibraryIntroAction();
                }}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-gutter-sm rounded-full bg-surface-container/90 border border-outline-variant hover:border-primary font-label text-label-sm text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
              >
                <BookOpen size={14} aria-hidden="true" />
                <span>Replay Intro</span>
              </button>
            )}

            {library.doorUnlocked ? (
              <button
                type="button"
                data-testid="library-exit-door-btn"
                onClick={handleExitLibraryDoor}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-gutter-md rounded-full bg-success-container border-2 border-success text-on-success-container font-label text-label-sm shadow-[0_0_24px_rgba(34,197,94,0.45)] hover:brightness-110 transition-all cursor-pointer"
              >
                <LockOpen size={16} aria-hidden="true" />
                <span>Exit Door: Unlocked!</span>
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded-full bg-surface-container/90 backdrop-blur-md border border-outline-variant text-on-surface-variant font-label text-label-sm">
                <Lock size={15} aria-hidden="true" />
                <span>Exit Door: Locked</span>
              </div>
            )}
          </div>
        </div>

        {/* INTRODUCTION VIEW */}
        {library.challengeState === "INTRODUCTION" && !library.completed && (
          <FadeIn>
            <Card
              variant="elevated"
              padding="lg"
              className="max-w-3xl mx-auto border-primary/45 shadow-[0_0_40px_rgba(168,85,247,0.22)]"
            >
              <div className="flex items-start gap-gutter-md">
                <LibraryGhostAvatar mood="neutral" />
                <div className="flex flex-col gap-1">
                  <Badge
                    variant="primary"
                    size="sm"
                    icon={<Sparkles size={13} aria-hidden="true" />}
                    className="w-fit"
                  >
                    Room 2 • The Haunted Library
                  </Badge>
                  <h1 className="font-display text-display-md-mobile sm:text-display-md text-on-surface">
                    The Whispering Bookshelves
                  </h1>
                </div>
              </div>

              <p className="font-body text-body-md sm:text-body-lg text-on-surface-variant">
                {LIBRARY_NARRATIVE.storyline}
              </p>

              <blockquote className="rounded-lg bg-surface-container-low border border-primary/35 p-gutter-md font-headline text-title-md text-on-surface">
                “{LIBRARY_NARRATIVE.ghostDialogue}”
              </blockquote>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
                {LIBRARY_ROUND_CONFIGS.map((cfg) => (
                  <div
                    key={cfg.round}
                    className="rounded-md bg-surface-container-low border border-outline-variant p-gutter-sm flex flex-col gap-0.5"
                  >
                    <span className="font-mono text-mono-sm text-gold">
                      Round {cfg.round}
                    </span>
                    <span className="font-label text-label-sm text-on-surface">
                      {cfg.sequenceLength} Symbols • {cfg.memoriseSeconds}s View
                    </span>
                    <span className="font-body text-body-sm text-on-surface-variant">
                      {cfg.answerSeconds}s to Answer
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-gutter-sm border-t border-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  onClick={() => {
                    audioService.playSfx("click");
                    router.push("/map");
                  }}
                  leftIcon={<ArrowLeft size={18} aria-hidden="true" />}
                >
                  Return to Map
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  data-testid="library-begin-btn"
                  onClick={handleBeginChallenge}
                  rightIcon={<ArrowRight size={18} aria-hidden="true" />}
                >
                  Begin Challenge
                </Button>
              </div>
            </Card>
          </FadeIn>
        )}

        {/* PAUSED VIEW (hides sequence & blocks input while deadlines continue) */}
        {library.challengeState === "PAUSED" && !library.completed && (
          <Card
            variant="elevated"
            padding="lg"
            className="max-w-xl mx-auto border-gold/50 text-center items-center"
          >
            <div className="w-14 h-14 rounded-full bg-gold-container border border-gold/50 flex items-center justify-center text-gold">
              <EyeOff size={26} aria-hidden="true" />
            </div>
            <h1 className="font-display text-display-md-mobile sm:text-display-md text-on-surface">
              Challenge Paused
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Symbols are hidden while paused. The round deadline continues in
              real time ({formatRemainingSeconds(library.answerDeadline, nowMs)}{" "}
              remaining until timeout).
            </p>
            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={() => {
                audioService.playSfx("click");
                setNowMs(Date.now());
                resumeLibraryChallengeAction();
              }}
              leftIcon={<Play size={18} aria-hidden="true" />}
            >
              Resume Challenge
            </Button>
          </Card>
        )}

        {/* MAIN PUZZLE GRID (READY / SHOW_SEQUENCE / PLAYER_INPUT / VALIDATING / ROUND_SUCCESS / ROUND_FAILED / READ-ONLY) */}
        {library.challengeState !== "INTRODUCTION" &&
          library.challengeState !== "PAUSED" && (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
              {/* Left 7 Cols: Ghost Prompt, Target Sequence Display, Answer Slots & Phase Actions */}
              <article className="lg:col-span-7 rounded-xl bg-surface-container/92 backdrop-blur-md border border-primary/40 p-gutter-md sm:p-gutter-lg flex flex-col gap-gutter-md shadow-[0_0_32px_rgba(168,85,247,0.22)]">
                {/* Ghost Header */}
                <header className="flex items-start justify-between gap-gutter-md">
                  <div className="flex items-center gap-gutter-md">
                    <LibraryGhostAvatar mood={ghostMood} />
                    <div>
                      <h1 className="font-headline text-headline-sm text-on-surface">
                        The Whispering Bookshelves
                      </h1>
                      <p className="font-body text-body-sm text-on-surface-variant">
                        {library.challengeState === "READY"
                          ? `Prepare yourself—Round ${library.currentRound} (${roundConfig.sequenceLength} symbols) begins in ${readySecondsLeft}s...`
                          : library.challengeState === "SHOW_SEQUENCE"
                            ? `Memorise the ${roundConfig.sequenceLength}-symbol sequence in order (${revealSecondsLeft}s left).`
                            : library.challengeState === "PLAYER_INPUT"
                              ? `Select the ${roundConfig.sequenceLength} symbols in order before time runs out (${answerSecondsLeft}s left).`
                              : library.challengeState === "ROUND_SUCCESS"
                                ? LIBRARY_NARRATIVE.roundSuccessDialogue[
                                    library.currentRound
                                  ]
                                : library.challengeState === "ROUND_FAILED"
                                  ? library.lastFailureReason ===
                                    "answer_timeout"
                                    ? LIBRARY_NARRATIVE.timeoutDialogue
                                    : LIBRARY_NARRATIVE.failureDialogue
                                  : "Library trial completed."}
                      </p>
                    </div>
                  </div>

                  {!library.completed &&
                    (library.challengeState === "READY" ||
                      library.challengeState === "SHOW_SEQUENCE" ||
                      library.challengeState === "PLAYER_INPUT") && (
                      <button
                        type="button"
                        onClick={() => {
                          audioService.playSfx("click");
                          pauseLibraryChallengeAction();
                        }}
                        aria-label="Pause challenge"
                        className="w-10 h-10 rounded-md bg-surface-container-low border border-outline-variant hover:border-primary flex items-center justify-center text-on-surface shrink-0 cursor-pointer"
                      >
                        <PauseCircle size={20} aria-hidden="true" />
                      </button>
                    )}
                </header>

                {/* GET READY COUNTDOWN BANNER */}
                {library.challengeState === "READY" && (
                  <div
                    data-testid="library-ready-countdown"
                    className="rounded-lg bg-primary-container/50 border border-primary/50 p-gutter-lg flex flex-col items-center justify-center text-center gap-gutter-xs"
                  >
                    <span className="font-label text-label-sm text-on-primary-container uppercase tracking-wider">
                      Get Ready for {roundConfig.label}
                    </span>
                    <span className="font-mono text-display-md text-gold tabular-nums">
                      {readySecondsLeft}
                    </span>
                    <span className="font-body text-body-sm text-on-surface-variant">
                      Input stays locked until the ghost finishes revealing the
                      symbols.
                    </span>
                  </div>
                )}

                {/* TARGET SEQUENCE DISPLAY (Shown ONLY during SHOW_SEQUENCE or READ-ONLY completed) */}
                {(library.challengeState === "SHOW_SEQUENCE" ||
                  library.completed) && (
                  <div
                    data-testid="target-sequence-box"
                    className="rounded-lg bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm"
                  >
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-wider">
                        Target Sequence
                      </span>
                      {library.challengeState === "SHOW_SEQUENCE" && (
                        <span className="font-mono text-mono-sm text-gold tabular-nums">
                          Hiding in {revealSecondsLeft}s
                        </span>
                      )}
                    </div>

                    {library.challengeState === "SHOW_SEQUENCE" && (
                      <ProgressIndicator
                        variant="bar"
                        value={Math.max(
                          0,
                          (library.revealDeadline ?? nowMs) - nowMs,
                        )}
                        max={roundConfig.memoriseSeconds * 1000}
                      />
                    )}

                    <div
                      className={`grid gap-gutter-sm ${
                        roundConfig.sequenceLength <= 3
                          ? "grid-cols-3"
                          : roundConfig.sequenceLength === 4
                            ? "grid-cols-4"
                            : "grid-cols-5"
                      }`}
                    >
                      {library.currentSequence.map((symId, idx) => {
                        const sym = LIBRARY_SYMBOL_BY_ID[symId];
                        const isIlluminated = idx === illuminatedIndex;
                        return (
                          <motion.div
                            key={`${symId}-${idx}`}
                            animate={
                              disableMotion
                                ? undefined
                                : isIlluminated
                                  ? { scale: 1.07 }
                                  : { scale: 1 }
                            }
                            transition={{ duration: 0.18 }}
                            data-testid={`target-symbol-${idx}`}
                            className={`h-20 rounded-lg bg-surface-container border-2 flex flex-col items-center justify-center gap-1 transition-colors ${
                              isIlluminated
                                ? `${sym.activeBgClass} ring-2 ring-gold shadow-[0_0_24px_rgba(251,191,36,0.45)]`
                                : sym.borderClass
                            }`}
                          >
                            <LibrarySymbolGlyph
                              symbolId={sym.id}
                              size={26}
                              className={sym.textClass}
                            />
                            <span className="font-label text-label-sm text-on-surface">
                              {sym.name}
                            </span>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* HIDDEN SEQUENCE VEIL DURING PLAYER_INPUT */}
                {(library.challengeState === "PLAYER_INPUT" ||
                  library.challengeState === "VALIDATING") && (
                  <div
                    data-testid="hidden-sequence-veil"
                    className="rounded-lg bg-surface-container-low border border-outline-variant p-gutter-sm flex items-center justify-between gap-gutter-sm"
                  >
                    <div className="flex items-center gap-gutter-xs text-on-surface-variant">
                      <EyeOff size={16} aria-hidden="true" />
                      <span className="font-body text-body-sm">
                        Sequence hidden — recall all {roundConfig.sequenceLength}{" "}
                        symbols in order.
                      </span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full font-mono text-mono-sm tabular-nums ${
                        answerSecondsLeft <= 5
                          ? "bg-danger-container text-on-danger-container animate-pulse"
                          : "bg-primary-container text-on-primary-container"
                      }`}
                    >
                      <Timer size={13} aria-hidden="true" />
                      {answerSecondsLeft}s
                    </span>
                  </div>
                )}

                {/* PLAYER ANSWER SLOTS */}
                <div className="rounded-lg bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
                  <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
                    <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-wider">
                      Your Answer Slots ({library.playerInput.length} /{" "}
                      {roundConfig.sequenceLength})
                    </span>

                    <div className="flex items-center gap-gutter-xs">
                      <button
                        type="button"
                        disabled={!inputEnabled || library.playerInput.length === 0}
                        onClick={handleUndoSymbol}
                        aria-label="Undo last symbol"
                        className="inline-flex items-center gap-1 min-h-[36px] px-gutter-sm rounded-md bg-surface-container border border-outline-variant hover:border-primary disabled:opacity-45 font-label text-label-sm text-on-surface cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Undo2 size={14} aria-hidden="true" />
                        <span>Undo</span>
                      </button>
                      <button
                        type="button"
                        disabled={!inputEnabled || library.playerInput.length === 0}
                        onClick={handleClearInput}
                        aria-label="Clear input"
                        className="inline-flex items-center gap-1 min-h-[36px] px-gutter-sm rounded-md bg-surface-container border border-outline-variant hover:border-primary disabled:opacity-45 font-label text-label-sm text-on-surface cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        <span>Clear</span>
                      </button>
                    </div>
                  </div>

                  <div
                    data-testid="library-answer-slots"
                    className={`grid gap-gutter-sm ${
                      roundConfig.sequenceLength <= 3
                        ? "grid-cols-3"
                        : roundConfig.sequenceLength === 4
                          ? "grid-cols-4"
                          : "grid-cols-5"
                    }`}
                  >
                    {Array.from({ length: roundConfig.sequenceLength }).map(
                      (_, slotIdx) => {
                        const pickedId = library.playerInput[slotIdx];
                        const pickedDef = pickedId
                          ? LIBRARY_SYMBOL_BY_ID[pickedId]
                          : null;

                        return (
                          <div
                            key={slotIdx}
                            data-testid={`answer-slot-${slotIdx}`}
                            className={`h-16 rounded-lg flex flex-col items-center justify-center gap-0.5 transition-all ${
                              pickedDef
                                ? `${pickedDef.activeBgClass} border-2`
                                : "bg-surface-container border-2 border-dashed border-outline text-on-surface-variant"
                            }`}
                          >
                            {pickedDef ? (
                              <>
                                <LibrarySymbolGlyph
                                  symbolId={pickedDef.id}
                                  size={22}
                                  className={pickedDef.textClass}
                                />
                                <span className="font-label text-label-sm text-on-surface">
                                  {pickedDef.name}
                                </span>
                              </>
                            ) : (
                              <span className="font-mono text-mono-sm">
                                {slotIdx + 1}
                              </span>
                            )}
                          </div>
                        );
                      },
                    )}
                  </div>

                  {/* Submit Sequence Action */}
                  {!library.completed &&
                    library.challengeState !== "ROUND_SUCCESS" &&
                    library.challengeState !== "ROUND_FAILED" && (
                      <Button
                        type="button"
                        variant="primary"
                        size="lg"
                        fullWidth
                        disabled={!canSubmit}
                        data-testid="submit-sequence-btn"
                        onClick={handleSubmitSequence}
                        leftIcon={<Send size={18} aria-hidden="true" />}
                      >
                        Submit Sequence ({library.playerInput.length}/
                        {roundConfig.sequenceLength})
                      </Button>
                    )}
                </div>

                {/* ROUND SUCCESS ACTION PANEL */}
                {library.challengeState === "ROUND_SUCCESS" && (
                  <div
                    data-testid="library-round-success"
                    className="rounded-lg bg-success-container/70 border border-success/50 p-gutter-md flex flex-col gap-gutter-sm"
                  >
                    <div className="flex items-center gap-gutter-xs text-on-success-container">
                      <CheckCircle2 size={20} aria-hidden="true" />
                      <span className="font-headline text-title-md">
                        Round {library.currentRound} Completed!
                      </span>
                    </div>
                    <p className="font-body text-body-sm text-on-success-container">
                      {
                        LIBRARY_NARRATIVE.roundSuccessDialogue[
                          library.currentRound
                        ]
                      }
                    </p>

                    {library.currentRound < 3 ? (
                      <Button
                        type="button"
                        variant="primary"
                        size="lg"
                        fullWidth
                        data-testid="continue-next-round-btn"
                        onClick={handleContinueRound}
                        rightIcon={<ArrowRight size={18} aria-hidden="true" />}
                      >
                        Continue to Round {library.currentRound + 1}
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="primary"
                        size="lg"
                        fullWidth
                        data-testid="unlock-exit-library-btn"
                        onClick={handleExitLibraryDoor}
                        leftIcon={<DoorOpen size={18} aria-hidden="true" />}
                      >
                        Exit Library &amp; Claim Pass
                      </Button>
                    )}
                  </div>
                )}

                {/* ROUND FAILED / RETRY ACTION PANEL */}
                {library.challengeState === "ROUND_FAILED" && (
                  <div
                    role="alert"
                    data-testid="library-round-failed"
                    className="rounded-lg bg-danger-container/75 border border-danger/55 p-gutter-md flex flex-col gap-gutter-sm"
                  >
                    <div className="flex items-center gap-gutter-xs text-on-danger-container">
                      <AlertTriangle size={20} aria-hidden="true" />
                      <span className="font-headline text-title-md">
                        {library.lastFailureReason === "answer_timeout"
                          ? "Time Expired (-10 pts)"
                          : "Incorrect Sequence (-10 pts)"}
                      </span>
                    </div>
                    <p className="font-body text-body-sm text-on-danger-container">
                      {library.lastFailureReason === "answer_timeout"
                        ? LIBRARY_NARRATIVE.timeoutDialogue
                        : LIBRARY_NARRATIVE.failureDialogue}
                    </p>
                    <Button
                      type="button"
                      variant="primary"
                      size="lg"
                      fullWidth
                      data-testid="retry-round-btn"
                      onClick={handleRetryRound}
                      leftIcon={<RotateCcw size={18} aria-hidden="true" />}
                    >
                      Retry Round {library.currentRound}
                    </Button>
                  </div>
                )}

                {/* Live Feedback Banner */}
                {feedbackMessage &&
                  library.challengeState !== "ROUND_SUCCESS" &&
                  library.challengeState !== "ROUND_FAILED" && (
                    <div
                      role="status"
                      aria-live="polite"
                      data-testid="library-feedback"
                      className={`rounded-md px-gutter-md py-gutter-xs border font-body text-body-sm ${getFeedbackClasses(feedbackKind)}`}
                    >
                      {feedbackMessage}
                    </div>
                  )}
              </article>

              {/* Right 5 Cols: Six Interactive Glowing Symbol Buttons */}
              <section
                aria-label="Symbol Controls"
                className="lg:col-span-5 rounded-xl bg-surface-container/92 backdrop-blur-md border border-outline-variant p-gutter-md sm:p-gutter-lg flex flex-col gap-gutter-md"
              >
                <div className="flex items-center justify-between gap-gutter-sm">
                  <h2 className="font-headline text-title-md text-on-surface">
                    Arcane Symbols
                  </h2>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    {inputEnabled
                      ? `Tap ${roundConfig.sequenceLength} symbols (Keys 1–6)`
                      : library.challengeState === "SHOW_SEQUENCE"
                        ? "Locked during memorisation"
                        : "Input locked"}
                  </span>
                </div>

                <div className="grid grid-cols-3 lg:grid-cols-2 gap-gutter-sm sm:gap-gutter-md">
                  {LIBRARY_SYMBOLS.map((sym, idx) => (
                    <motion.button
                      key={sym.id}
                      type="button"
                      disabled={!inputEnabled}
                      whileTap={
                        disableMotion || !inputEnabled ? undefined : { scale: 0.96 }
                      }
                      data-testid={`symbol-btn-${sym.id}`}
                      aria-label={`Select ${sym.name} symbol (Shortcut ${idx + 1})`}
                      onClick={() => handleSelectSymbol(sym.id)}
                      className={`min-h-[68px] sm:min-h-[84px] rounded-lg bg-surface-container-low border-2 flex flex-col items-center justify-center gap-1 transition-all duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold ${
                        inputEnabled
                          ? `${sym.borderClass} ${sym.glowClass} cursor-pointer hover:bg-surface-container`
                          : "border-outline-variant opacity-50 cursor-not-allowed"
                      }`}
                    >
                      <LibrarySymbolGlyph
                        symbolId={sym.id}
                        size={26}
                        className={sym.textClass}
                      />
                      <span className="font-label text-label-sm text-on-surface">
                        {sym.name}
                      </span>
                    </motion.button>
                  ))}
                </div>

                {/* Live Round Metrics Summary */}
                <div className="rounded-lg bg-surface-container-low border border-outline-variant p-gutter-sm grid grid-cols-3 gap-gutter-xs text-center">
                  <div className="flex flex-col">
                    <span className="font-label text-label-sm text-on-surface-variant">
                      Score Est.
                    </span>
                    <span className="font-mono text-mono-sm text-gold tabular-nums">
                      {recordedRoomScore}/100
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-label text-label-sm text-on-surface-variant">
                      Wrong
                    </span>
                    <span className="font-mono text-mono-sm text-on-surface tabular-nums">
                      {library.incorrectAttempts}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-label text-label-sm text-on-surface-variant">
                      Timeouts
                    </span>
                    <span className="font-mono text-mono-sm text-on-surface tabular-nums">
                      {library.timeoutCount}
                    </span>
                  </div>
                </div>
              </section>
            </section>
          )}
      </div>
    </StageContainer>
  );
}
