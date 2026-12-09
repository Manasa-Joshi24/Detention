"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BatteryWarning,
  Columns2,
  Footprints,
  KeyRound,
  Moon,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Volume2,
  Zap,
} from "lucide-react";
import { FadeIn } from "@/components/animations";
import {
  ConfirmationModal,
  GameHud,
  LevelCompletion,
  LevelFailureOverlay,
} from "@/components/game";
import { StageContainer } from "@/components/layout";
import { Badge, Button, Card } from "@/components/ui";
import {
  CORRIDOR_EXTRA_MOVE_PENALTY,
  CORRIDOR_FAIL_PENALTY,
  CORRIDOR_MAZE_CONFIG,
  CORRIDOR_NARRATIVE,
  CORRIDOR_TRAP_PENALTY,
} from "@/data";
import {
  CORRIDOR_MINIMUM_SAFE_MOVES,
  calculateCorridorScore,
  formatElapsedTime,
} from "@/engine";
import { useHydrated } from "@/hooks";
import { audioService } from "@/services";
import { useGameStore } from "@/stores";
import type {
  CorridorActionResult,
  CorridorDirection,
  CorridorFeedbackKind,
} from "@/types";
import { getCompletionPercentage } from "@/utils";
import { CorridorBackdrop } from "./CorridorBackdrop";
import { CorridorMazeGrid } from "./CorridorMazeGrid";

function getFeedbackClasses(kind: CorridorFeedbackKind): string {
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

export function CorridorScene() {
  const router = useRouter();
  const hydrated = useHydrated();

  const corridor = useGameStore((state) => state.corridor);
  const completedLevels = useGameStore((state) => state.completedLevels);
  const levelSyncStatus = useGameStore((state) => state.levelSyncStatus[3]);
  const levelSyncError = useGameStore((state) => state.levelSyncErrors[3]);
  const syncLevelCompletionAction = useGameStore(
    (state) => state.syncLevelCompletionAction,
  );
  const levelScores = useGameStore((state) => state.levelScores);
  const totalScore = useGameStore((state) => state.totalScore);

  const enterCorridorAction = useGameStore(
    (state) => state.enterCorridorAction,
  );
  const beginCorridorChallengeAction = useGameStore(
    (state) => state.beginCorridorChallengeAction,
  );
  const moveCorridorPlayerAction = useGameStore(
    (state) => state.moveCorridorPlayerAction,
  );
  const retryCorridorAttemptAction = useGameStore(
    (state) => state.retryCorridorAttemptAction,
  );
  const pauseCorridorChallengeAction = useGameStore(
    (state) => state.pauseCorridorChallengeAction,
  );
  const resumeCorridorChallengeAction = useGameStore(
    (state) => state.resumeCorridorChallengeAction,
  );

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [feedbackKind, setFeedbackKind] =
    useState<CorridorFeedbackKind>("info");
  const [confirmRestartOpen, setConfirmRestartOpen] = useState(false);
  const [inspectReadOnlyRoom, setInspectReadOnlyRoom] = useState(false);
  const moveThrottleRef = useRef<number>(0);

  useEffect(() => {
    if (!hydrated) return;
    enterCorridorAction();
  }, [hydrated, enterCorridorAction]);

  useEffect(() => {
    if (!hydrated || corridor.completed) return;
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [hydrated, corridor.completed]);

  const applyMoveAudio = useCallback((result: CorridorActionResult) => {
    if (result.newlyCompleted) {
      audioService.playSfx("victory");
      return;
    }
    if (result.failedNow) {
      audioService.playSfx("awaken");
      return;
    }
    if (result.keyCollectedNow) {
      audioService.playSfx("key");
      return;
    }
    if (result.trapTriggered) {
      audioService.playSfx("trap");
      return;
    }
    if (!result.ok) {
      audioService.playSfx("error");
      return;
    }
    if (result.state.energy <= 5) {
      audioService.playSfx("low_energy");
      return;
    }
    audioService.playSfx("step");
  }, []);

  const handleMove = useCallback(
    (direction: CorridorDirection) => {
      const now = Date.now();
      if (now - moveThrottleRef.current < 70) {
        return;
      }
      moveThrottleRef.current = now;

      const result = moveCorridorPlayerAction(direction);
      setFeedbackMessage(result.message);
      setFeedbackKind(result.feedbackKind);
      applyMoveAudio(result);
    },
    [moveCorridorPlayerAction, applyMoveAudio],
  );

  // Keyboard controls: Arrow keys + WASD (prevents scroll & ignores key-repeat)
  useEffect(() => {
    if (
      corridor.challengeState !== "ACTIVE" ||
      corridor.completed ||
      confirmRestartOpen
    ) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.repeat) return;

      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      let dir: CorridorDirection | null = null;
      switch (event.key) {
        case "ArrowUp":
        case "w":
        case "W":
          dir = "up";
          break;
        case "ArrowDown":
        case "s":
        case "S":
          dir = "down";
          break;
        case "ArrowLeft":
        case "a":
        case "A":
          dir = "left";
          break;
        case "ArrowRight":
        case "d":
        case "D":
          dir = "right";
          break;
      }

      if (dir) {
        event.preventDefault();
        handleMove(dir);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    corridor.challengeState,
    corridor.completed,
    confirmRestartOpen,
    handleMove,
  ]);

  const handleRetryAfterFailure = useCallback(() => {
    audioService.playSfx("click");
    const result = retryCorridorAttemptAction({ voluntaryRestart: false });
    setFeedbackMessage(result.message);
    setFeedbackKind(result.feedbackKind);
  }, [retryCorridorAttemptAction]);

  const handleConfirmVoluntaryRestart = useCallback(() => {
    setConfirmRestartOpen(false);
    audioService.playSfx("click");
    const result = retryCorridorAttemptAction({ voluntaryRestart: true });
    setFeedbackMessage(result.message);
    setFeedbackKind(result.feedbackKind);
  }, [retryCorridorAttemptAction]);

  const handlePauseOverlayChange = useCallback(
    (isOpen: boolean) => {
      if (isOpen) {
        pauseCorridorChallengeAction();
      } else {
        resumeCorridorChallengeAction();
      }
    },
    [pauseCorridorChallengeAction, resumeCorridorChallengeAction],
  );

  const estimatedRoomScore = calculateCorridorScore(
    corridor.moves,
    corridor.trapEncounters,
    corridor.failedAttempts,
  );
  const recordedRoomScore = completedLevels.includes(3)
    ? levelScores[3]
    : estimatedRoomScore;

  const elapsedTimeText = formatElapsedTime(
    corridor.startedAt,
    corridor.completed ? corridor.completedAt : nowMs,
  );

  const hudTelemetry = {
    roomNumber: 3 as const,
    roomName: "The Forbidden Corridor",
    roomScoreEstimate: recordedRoomScore,
    roomMaxScore: 100,
    objectiveLabel: "Moves",
    objectiveValue: String(corridor.moves),
    elapsedTimeText,
    countdownLabel: "Key",
    countdownValue: corridor.hasKey ? "Found" : "Missing",
    countdownUrgent: !corridor.hasKey,
    extraTelemetryChips: (
      <>
        <div className="flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-md bg-surface-container border border-outline-variant">
          <Zap
            size={14}
            className={corridor.energy <= 5 ? "text-danger" : "text-success"}
            aria-hidden="true"
          />
          <span className="font-label text-label-sm text-on-surface-variant">
            Energy:
          </span>
          <span
            className={`font-mono text-mono-sm tabular-nums ${
              corridor.energy <= 5 ? "text-danger font-bold" : "text-success"
            }`}
          >
            {corridor.energy}/{CORRIDOR_MAZE_CONFIG.maxEnergy}
          </span>
        </div>
        <div className="flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-md bg-surface-container border border-outline-variant">
          <Volume2
            size={14}
            className={corridor.noise >= 4 ? "text-danger" : "text-warning"}
            aria-hidden="true"
          />
          <span className="font-label text-label-sm text-on-surface-variant">
            Noise:
          </span>
          <span
            className={`font-mono text-mono-sm tabular-nums ${
              corridor.noise >= 4 ? "text-danger font-bold" : "text-on-surface"
            }`}
          >
            {Math.min(6, corridor.noise)}/6
          </span>
        </div>
      </>
    ),
    isRoomCompleted: corridor.completed,
  };

  if (corridor.completed && !inspectReadOnlyRoom) {
    const winningMoves = corridor.winningMoves ?? corridor.moves;
    const extraMoves = Math.max(0, winningMoves - CORRIDOR_MINIMUM_SAFE_MOVES);
    const extraMoveDeduction = extraMoves * CORRIDOR_EXTRA_MOVE_PENALTY;
    const trapDeduction = corridor.trapEncounters * CORRIDOR_TRAP_PENALTY;
    const failDeduction = corridor.failedAttempts * CORRIDOR_FAIL_PENALTY;
    const totalDeduction = extraMoveDeduction + trapDeduction + failDeduction;
    const remainingEnergy = corridor.winningEnergyRemaining ?? corridor.energy;
    const progressPercent = getCompletionPercentage(completedLevels);

    return (
      <StageContainer
        scrimVariant="solid"
        showFog={false}
        header={
          <GameHud
            subtitle="Room 3 • The Forbidden Corridor Cleared"
            showReturnToMapInSettings
            showReturnToMapButton
            gameplayTelemetry={hudTelemetry}
          />
        }
        mainClassName="px-gutter-md md:px-gutter-xl py-gutter-lg md:py-gutter-xl justify-center"
      >
        <LevelCompletion
          completedLevel={3}
          roomTitle="CORRIDOR ESCAPED!"
          roomBadge="Room 3 of 4 Cleared"
          subtitle="You recovered the Laboratory Security Key and slipped past the sleeping hall guardian into the Science Wing."
          pointsEarned={recordedRoomScore}
          summaryStatLabel="Total Movements"
          summaryStatValue={`${winningMoves} (Min ${CORRIDOR_MINIMUM_SAFE_MOVES})`}
          wrongAnswersCount={corridor.trapEncounters}
          wrongAnswerDeduction={trapDeduction}
          primaryPenaltyLabel="Trap Encounters"
          hintsUsedCount={corridor.failedAttempts}
          hintDeduction={failDeduction}
          secondaryPenaltyLabel="Failed Attempts"
          extraBreakdownRows={[
            {
              label: `Extra Moves (${extraMoves})`,
              value: extraMoveDeduction > 0 ? `-${extraMoveDeduction}` : "0",
              tone: extraMoveDeduction > 0 ? "warning" : "neutral",
            },
            {
              label: "Remaining Energy",
              value: `${remainingEnergy} / ${CORRIDOR_MAZE_CONFIG.maxEnergy}`,
              tone: "success",
            },
          ]}
          totalDeductionAmount={totalDeduction}
          completionTimeFormatted={elapsedTimeText}
          totalScore={totalScore}
          progressPercent={progressPercent}
          nextRoomUnlockedLabel="Level 4: The Science Laboratory is now unlocked on the school map."
          rewardBadgeText="Security Key stored in your persistent inventory."
          inspectReadOnlyLabel="Inspect Solved Corridor (Read-Only)"
          isReviewMode={completedLevels.includes(3)}
          syncStatus={levelSyncStatus}
          syncError={levelSyncError}
          onRetrySync={() => void syncLevelCompletionAction(3)}
          onContinueAdventure={() => {
            audioService.playSfx("click");
            router.push("/game/laboratory");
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

  // Failure Overlay Content
  let failureTitle = "Caught in the Corridor!";
  let failureBadge = `Monster Awakened • Noise ${Math.min(6, corridor.noise)}/6`;
  let failureDescription =
    "Noise reached the threshold and woke the sleeping hall guardian. Avoid floorboard traps and keep clear of the guardian on retry.";
  let failureIcon: "noise" | "energy" | "monster" = "noise";

  if (corridor.failureReason === "energy_exhausted") {
    failureTitle = "Out of Energy!";
    failureBadge = `Energy Exhausted • 0/${CORRIDOR_MAZE_CONFIG.maxEnergy}`;
    failureDescription =
      "You ran out of stamina before reaching the Science Lab door. Plan a more direct route around the traps.";
    failureIcon = "energy";
  } else if (corridor.failureReason === "monster_collision") {
    failureTitle = "Awakened the Hall Guardian!";
    failureBadge = "Monster Collision";
    failureDescription =
      "You stepped directly onto the sleeping guardian's tile and startled it awake. Give its corner wide berth next run.";
    failureIcon = "monster";
  }

  const maxEnergy = CORRIDOR_MAZE_CONFIG.maxEnergy;
  const energyPct = Math.max(0, Math.min(100, (corridor.energy / maxEnergy) * 100));
  const lowEnergy = corridor.energy <= 5;
  const noiseWarning = corridor.noise >= 4;
  const movesUntilToggle =
    CORRIDOR_MAZE_CONFIG.changingWallToggleInterval -
    (corridor.moves % CORRIDOR_MAZE_CONFIG.changingWallToggleInterval);

  return (
    <StageContainer
      scrimVariant="subtle"
      showFog={false}
      header={
        <GameHud
          subtitle="Room 3 • The Forbidden Corridor"
          showReturnToMapInSettings
          showReturnToMapButton
          gameplayTelemetry={hudTelemetry}
          onPauseOverlayChange={handlePauseOverlayChange}
        />
      }
      mainClassName="relative flex-1 w-full overflow-hidden flex flex-col justify-between"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none opacity-40"
      >
        <CorridorBackdrop
          monsterAwakened={corridor.monsterAwakened}
          doorUnlocked={corridor.hasKey}
        />
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-surface/80 via-surface/65 to-surface/90 pointer-events-none"
      />

      <div className="relative z-10 max-w-7xl w-full mx-auto px-gutter-md md:px-gutter-lg py-gutter-md md:py-gutter-lg flex-1 flex flex-col gap-gutter-md">
        {corridor.completed && inspectReadOnlyRoom && (
          <div className="rounded-lg bg-success-container/60 border border-success/50 px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-sm text-on-success-container">
              Viewing <strong>Room 3: The Forbidden Corridor</strong> in
              read-only completed mode.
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

        {/* INTRODUCTION SCREEN (once per session) */}
        {corridor.challengeState === "INTRODUCTION" && !corridor.completed && (
          <FadeIn>
            <Card
              variant="elevated"
              padding="lg"
              className="max-w-3xl mx-auto border-primary/45 shadow-[0_0_40px_rgba(168,85,247,0.22)]"
            >
              <Badge
                variant="primary"
                size="sm"
                icon={<Sparkles size={13} aria-hidden="true" />}
                className="w-fit"
              >
                Room 3 • The Forbidden Corridor
              </Badge>

              <h1 className="font-display text-display-md-mobile sm:text-display-md text-on-surface">
                Stealth Through the Dark Wing
              </h1>

              <p className="font-body text-body-md sm:text-body-lg text-on-surface-variant">
                {CORRIDOR_NARRATIVE.storyline}
              </p>

              <blockquote className="rounded-lg bg-surface-container-low border border-gold/40 p-gutter-md font-headline text-title-md text-on-surface">
                Objective: {CORRIDOR_NARRATIVE.objective}
              </blockquote>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
                <div className="rounded-md bg-surface-container-low border border-outline-variant p-gutter-sm">
                  <span className="font-mono text-mono-sm text-success block">
                    24 Energy
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    1 energy per step. Traps drain 3 extra.
                  </span>
                </div>
                <div className="rounded-md bg-surface-container-low border border-outline-variant p-gutter-sm">
                  <span className="font-mono text-mono-sm text-warning block">
                    Noise Limit: 6
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    Traps +3 noise. Guardian proximity +2.
                  </span>
                </div>
                <div className="rounded-md bg-surface-container-low border border-outline-variant p-gutter-sm">
                  <span className="font-mono text-mono-sm text-gold block">
                    Shifting Gate (Row 1, Col 5)
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    Toggles open/closed every 4 valid steps.
                  </span>
                </div>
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
                  data-testid="corridor-begin-btn"
                  onClick={() => {
                    audioService.playSfx("click");
                    beginCorridorChallengeAction();
                  }}
                  rightIcon={<ArrowRight size={18} aria-hidden="true" />}
                >
                  Begin Challenge
                </Button>
              </div>
            </Card>
          </FadeIn>
        )}

        {/* FAILED OVERLAY */}
        {corridor.challengeState === "FAILED" && !corridor.completed && (
          <LevelFailureOverlay
            iconKind={failureIcon}
            badgeText={failureBadge}
            title={failureTitle}
            description={failureDescription}
            penaltySummary={`Score Penalty: -${CORRIDOR_FAIL_PENALTY} Points (Failed Attempts: ${corridor.failedAttempts})`}
            preservationNote="Classroom & Library scores stay saved. Retry resets your position, 24 energy, 0 noise, and returns the Security Key to the maze while keeping accumulated penalties."
            onRetryLevel={handleRetryAfterFailure}
            onViewInstructions={() => {
              audioService.playSfx("click");
              router.push("/instructions");
            }}
            onReturnToMap={() => {
              audioService.playSfx("click");
              router.push("/map");
            }}
          />
        )}

        {/* MAIN 7x7 MAZE + STEALTH PANEL */}
        {corridor.challengeState !== "INTRODUCTION" &&
          corridor.challengeState !== "FAILED" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
              {/* Left 8 Cols: 7x7 Maze Grid */}
              <section
                aria-label="7 by 7 Corridor Maze"
                className="lg:col-span-8 rounded-xl bg-surface-container/92 backdrop-blur-md border border-primary/40 p-gutter-md sm:p-gutter-lg flex flex-col items-center gap-gutter-md shadow-[0_0_32px_rgba(168,85,247,0.2)]"
              >
                <div className="w-full flex flex-wrap items-center justify-between gap-gutter-sm">
                  <div>
                    <h1 className="font-headline text-headline-sm text-on-surface">
                      The Forbidden Corridor
                    </h1>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {CORRIDOR_NARRATIVE.objective}
                    </p>
                  </div>

                  {/* Changing-Wall Status Pill */}
                  <div
                    data-testid="changing-wall-indicator"
                    className={`inline-flex items-center gap-1.5 px-gutter-sm py-1 rounded-full border font-label text-label-sm ${
                      corridor.changingWallClosed
                        ? "bg-warning-container/70 border-warning text-on-warning-container"
                        : "bg-surface-container-low border-outline-variant text-on-surface-variant"
                    }`}
                  >
                    <Columns2 size={14} aria-hidden="true" />
                    <span>
                      Shifting Gate:{" "}
                      <strong>
                        {corridor.changingWallClosed ? "Closed" : "Open"}
                      </strong>{" "}
                      ({movesUntilToggle} move
                      {movesUntilToggle === 1 ? "" : "s"})
                    </span>
                  </div>
                </div>

                {/* Accessible Legend */}
                <div className="w-full flex flex-wrap items-center justify-center sm:justify-start gap-gutter-sm text-label-sm font-label">
                  <span className="inline-flex items-center gap-1 text-on-primary-container">
                    <Footprints size={14} aria-hidden="true" /> You
                  </span>
                  <span className="inline-flex items-center gap-1 text-gold">
                    <KeyRound size={14} aria-hidden="true" /> Key
                  </span>
                  <span className="inline-flex items-center gap-1 text-danger">
                    <AlertTriangle size={14} aria-hidden="true" /> Trap (-3E,
                    +3N)
                  </span>
                  <span className="inline-flex items-center gap-1 text-on-secondary-container">
                    <Moon size={14} aria-hidden="true" /> Guardian
                  </span>
                  <span className="inline-flex items-center gap-1 text-success">
                    <Sparkles size={14} aria-hidden="true" /> Exit
                  </span>
                </div>

                <CorridorMazeGrid
                  playerRow={corridor.playerRow}
                  playerCol={corridor.playerCol}
                  hasKey={corridor.hasKey}
                  monsterAwakened={corridor.monsterAwakened}
                  changingWallClosed={corridor.changingWallClosed}
                />
              </section>

              {/* Right 4 Cols: Stealth Telemetry & Controls */}
              <aside className="lg:col-span-4 flex flex-col gap-gutter-md">
                <Card
                  variant="default"
                  padding="lg"
                  className="border-outline-variant"
                >
                  <header className="flex items-center justify-between gap-gutter-sm">
                    <h2 className="font-headline text-title-md text-on-surface">
                      Stealth Status
                    </h2>
                    <span
                      data-testid="corridor-monster-status"
                      className={`px-gutter-sm py-0.5 rounded-full font-label text-label-sm ${
                        corridor.monsterAwakened
                          ? "bg-danger-container text-on-danger-container"
                          : noiseWarning
                            ? "bg-warning-container text-on-warning-container"
                            : "bg-secondary-container text-on-secondary-container"
                      }`}
                    >
                      {corridor.monsterAwakened
                        ? "Guardian: Awakened!"
                        : noiseWarning
                          ? "Guardian: Stirring!"
                          : "Monster: Sleeping"}
                    </span>
                  </header>

                  {/* Energy Indicator */}
                  <div className="flex flex-col gap-gutter-xs">
                    <div className="flex items-center justify-between font-mono text-mono-sm tabular-nums">
                      <span className="text-on-surface-variant flex items-center gap-1">
                        {lowEnergy ? (
                          <BatteryWarning
                            size={16}
                            className="text-danger"
                            aria-hidden="true"
                          />
                        ) : (
                          <Zap
                            size={16}
                            className="text-success"
                            aria-hidden="true"
                          />
                        )}
                        Energy
                      </span>
                      <span
                        data-testid="corridor-energy-value"
                        className={
                          lowEnergy
                            ? "text-danger font-bold"
                            : corridor.energy <= 10
                              ? "text-warning"
                              : "text-success"
                        }
                      >
                        {corridor.energy} / {maxEnergy}
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-surface-container-high overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-150 ${
                          lowEnergy
                            ? "bg-danger"
                            : corridor.energy <= 10
                              ? "bg-warning"
                              : "bg-success"
                        }`}
                        style={{ width: `${energyPct}%` }}
                      />
                    </div>
                    {lowEnergy && !corridor.completed && (
                      <span className="font-body text-body-sm text-danger">
                        Low energy warning! Every step counts.
                      </span>
                    )}
                  </div>

                  {/* Noise Indicator (0/6) */}
                  <div className="flex flex-col gap-gutter-xs">
                    <div className="flex items-center justify-between font-mono text-mono-sm tabular-nums">
                      <span className="text-on-surface-variant flex items-center gap-1">
                        <Volume2
                          size={16}
                          className={noiseWarning ? "text-danger" : "text-warning"}
                          aria-hidden="true"
                        />
                        Noise Level
                      </span>
                      <span
                        data-testid="corridor-noise-value"
                        className={
                          noiseWarning ? "text-danger font-bold" : "text-on-surface"
                        }
                      >
                        {Math.min(6, corridor.noise)} / 6
                      </span>
                    </div>

                    <div className="grid grid-cols-6 gap-1">
                      {Array.from({ length: 6 }).map((_, idx) => {
                        const active = idx < corridor.noise;
                        return (
                          <span
                            key={idx}
                            className={`h-2.5 rounded-sm transition-colors ${
                              active
                                ? corridor.noise >= 4
                                  ? "bg-danger"
                                  : "bg-warning"
                                : "bg-surface-container-high"
                            }`}
                          />
                        );
                      })}
                    </div>

                    {noiseWarning && !corridor.completed && (
                      <span className="font-body text-body-sm text-warning flex items-center gap-1">
                        <ShieldAlert size={14} aria-hidden="true" />
                        Noise approaching limit (6 wakes guardian)!
                      </span>
                    )}
                  </div>

                  {/* Counters Grid */}
                  <div className="grid grid-cols-3 gap-gutter-xs pt-gutter-xs border-t border-outline-variant">
                    <div className="rounded-md bg-surface-container-low p-gutter-xs border border-outline-variant text-center">
                      <span className="font-label text-label-sm text-on-surface-variant block">
                        Moves
                      </span>
                      <span
                        data-testid="corridor-moves-value"
                        className="font-mono text-mono-md text-on-surface tabular-nums"
                      >
                        {corridor.moves}
                      </span>
                    </div>
                    <div className="rounded-md bg-surface-container-low p-gutter-xs border border-outline-variant text-center">
                      <span className="font-label text-label-sm text-on-surface-variant block">
                        Traps
                      </span>
                      <span
                        data-testid="corridor-traps-value"
                        className="font-mono text-mono-md text-on-surface tabular-nums"
                      >
                        {corridor.trapEncounters}
                      </span>
                    </div>
                    <div className="rounded-md bg-surface-container-low p-gutter-xs border border-outline-variant text-center">
                      <span className="font-label text-label-sm text-on-surface-variant block">
                        Key
                      </span>
                      <span
                        data-testid="corridor-key-status"
                        className={`font-mono text-mono-sm ${
                          corridor.hasKey ? "text-success" : "text-gold"
                        }`}
                      >
                        {corridor.hasKey ? "Collected" : "Missing"}
                      </span>
                    </div>
                  </div>

                  {/* D-Pad & Keyboard Instructions */}
                  <div className="flex flex-col items-center gap-gutter-sm pt-gutter-xs border-t border-outline-variant">
                    <span className="font-body text-body-sm text-on-surface-variant text-center">
                      Use Arrow Keys, WASD, or D-Pad
                    </span>

                    <div className="grid grid-cols-3 gap-gutter-xs w-40">
                      <div />
                      <button
                        type="button"
                        data-testid="dpad-up"
                        disabled={
                          corridor.completed ||
                          corridor.challengeState !== "ACTIVE"
                        }
                        onClick={() => handleMove("up")}
                        aria-label="Move up"
                        className="w-12 h-12 rounded-md bg-surface-container-low border border-outline-variant hover:border-primary active:bg-primary-container disabled:opacity-45 flex items-center justify-center text-on-surface cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ArrowUp size={20} aria-hidden="true" />
                      </button>
                      <div />
                      <button
                        type="button"
                        data-testid="dpad-left"
                        disabled={
                          corridor.completed ||
                          corridor.challengeState !== "ACTIVE"
                        }
                        onClick={() => handleMove("left")}
                        aria-label="Move left"
                        className="w-12 h-12 rounded-md bg-surface-container-low border border-outline-variant hover:border-primary active:bg-primary-container disabled:opacity-45 flex items-center justify-center text-on-surface cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ArrowLeft size={20} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        data-testid="dpad-down"
                        disabled={
                          corridor.completed ||
                          corridor.challengeState !== "ACTIVE"
                        }
                        onClick={() => handleMove("down")}
                        aria-label="Move down"
                        className="w-12 h-12 rounded-md bg-surface-container-low border border-outline-variant hover:border-primary active:bg-primary-container disabled:opacity-45 flex items-center justify-center text-on-surface cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ArrowDown size={20} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        data-testid="dpad-right"
                        disabled={
                          corridor.completed ||
                          corridor.challengeState !== "ACTIVE"
                        }
                        onClick={() => handleMove("right")}
                        aria-label="Move right"
                        className="w-12 h-12 rounded-md bg-surface-container-low border border-outline-variant hover:border-primary active:bg-primary-container disabled:opacity-45 flex items-center justify-center text-on-surface cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ArrowRight size={20} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Feedback Banner */}
                  <div
                    role="status"
                    aria-live="polite"
                    data-testid="corridor-feedback"
                    className={`rounded-md px-gutter-sm py-gutter-xs border font-body text-body-sm ${getFeedbackClasses(feedbackKind)}`}
                  >
                    {feedbackMessage ??
                      (corridor.hasKey
                        ? "Security Key collected! Move to the exit at bottom-right."
                        : "Find the glowing Security Key without waking the guardian.")}
                  </div>

                  {/* Voluntary Restart */}
                  {!corridor.completed && (
                    <footer className="pt-gutter-xs border-t border-outline-variant">
                      <Button
                        type="button"
                        variant="secondary"
                        size="md"
                        fullWidth
                        data-testid="corridor-restart-btn"
                        onClick={() => {
                          audioService.playSfx("click");
                          setConfirmRestartOpen(true);
                        }}
                        leftIcon={<RefreshCw size={16} aria-hidden="true" />}
                      >
                        Restart Level (-10 pts)
                      </Button>
                    </footer>
                  )}
                </Card>
              </aside>
            </div>
          )}
      </div>

      {/* Voluntary Restart Confirmation */}
      <ConfirmationModal
        open={confirmRestartOpen}
        onCancel={() => setConfirmRestartOpen(false)}
        onConfirm={handleConfirmVoluntaryRestart}
        title="Restart Corridor Attempt?"
        description="Restarting an active attempt resets your position, energy, noise, and Security Key to the start AND adds a -10 point failed-attempt penalty (existing trap penalties are also retained)."
        confirmLabel="Confirm Restart (-10 pts)"
        cancelLabel="Keep Going"
        variant="danger"
      />
    </StageContainer>
  );
}
