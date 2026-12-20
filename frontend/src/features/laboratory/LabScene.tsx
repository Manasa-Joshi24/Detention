"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  KeyRound,
  Lock,
  LockOpen,
  Radio,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { FadeIn } from "@/components/animations";
import {
  ConfirmationModal,
  GameHud,
  LevelCompletion,
  LevelFailureOverlay,
} from "@/components/game";
import { StageContainer } from "@/components/layout";
import { Badge, Button, Card, ProgressIndicator } from "@/components/ui";
import {
  LAB_EXCESS_ROTATION_PENALTY,
  LAB_FAIL_PENALTY,
  LAB_MAX_ROTATIONS,
  LAB_NARRATIVE,
  LAB_PUZZLE_CONFIG,
} from "@/data";
import {
  LAB_MINIMUM_ROTATIONS,
  calculateLabScore,
  formatElapsedTime,
  simulateLaserBeam,
} from "@/engine";
import { useHydrated } from "@/hooks";
import { audioService } from "@/services";
import { useGameStore } from "@/stores";
import type { LabActionResult, LabFeedbackKind } from "@/types";
import { getCompletionPercentage } from "@/utils";
import { LabBackdrop } from "./LabBackdrop";
import { LabLaserGrid } from "./LabLaserGrid";

function getFeedbackClasses(kind: LabFeedbackKind): string {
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

export function LabScene() {
  const router = useRouter();
  const hydrated = useHydrated();

  const laboratory = useGameStore((state) => state.laboratory);
  const completedLevels = useGameStore((state) => state.completedLevels);
  const levelSyncStatus = useGameStore((state) => state.levelSyncStatus[4]);
  const levelSyncError = useGameStore((state) => state.levelSyncErrors[4]);
  const syncLevelCompletionAction = useGameStore(
    (state) => state.syncLevelCompletionAction,
  );
  const levelScores = useGameStore((state) => state.levelScores);
  const totalScore = useGameStore((state) => state.totalScore);

  const enterLaboratoryAction = useGameStore(
    (state) => state.enterLaboratoryAction,
  );
  const beginLaboratoryChallengeAction = useGameStore(
    (state) => state.beginLaboratoryChallengeAction,
  );
  const rotateLabMirrorAction = useGameStore(
    (state) => state.rotateLabMirrorAction,
  );
  const retryLaboratoryAttemptAction = useGameStore(
    (state) => state.retryLaboratoryAttemptAction,
  );
  const pauseLaboratoryChallengeAction = useGameStore(
    (state) => state.pauseLaboratoryChallengeAction,
  );
  const resumeLaboratoryChallengeAction = useGameStore(
    (state) => state.resumeLaboratoryChallengeAction,
  );

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [feedbackKind, setFeedbackKind] = useState<LabFeedbackKind>("info");
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [inspectReadOnlyRoom, setInspectReadOnlyRoom] = useState(false);

  useEffect(() => {
    if (!hydrated) return;
    enterLaboratoryAction();
  }, [hydrated, enterLaboratoryAction]);

  useEffect(() => {
    if (!hydrated || laboratory.completed) return;
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [hydrated, laboratory.completed]);

  const simulation = simulateLaserBeam(
    LAB_PUZZLE_CONFIG,
    laboratory.mirrorOrientations,
  );

  const handleMirrorSound = useCallback((result: LabActionResult) => {
    if (result.newlyCompleted) {
      audioService.playSfx("victory");
      return;
    }
    if (result.failedNow) {
      audioService.playSfx("error");
      return;
    }
    if (result.simulation.obstacleHit) {
      audioService.playSfx("obstacle");
      return;
    }
    if (result.state.rotationsRemaining <= 2) {
      audioService.playSfx("low_energy");
      return;
    }
    audioService.playSfx("rotate");
  }, []);

  const handleRotateMirror = useCallback(
    (row: number, col: number) => {
      const result = rotateLabMirrorAction(row, col);
      setFeedbackMessage(result.message);
      setFeedbackKind(result.feedbackKind);
      if (result.ok || result.failedNow) {
        handleMirrorSound(result);
      }
    },
    [rotateLabMirrorAction, handleMirrorSound],
  );

  const handleNonMirrorClick = useCallback(() => {
    audioService.playSfx("click");
    setFeedbackMessage(
      "Only the 3 glowing mirrors (M1, M2, M3) rotate. No rotation consumed.",
    );
    setFeedbackKind("info");
  }, []);

  const handleRetryAfterFailure = useCallback(() => {
    audioService.playSfx("click");
    const result = retryLaboratoryAttemptAction({ voluntaryRestart: false });
    setFeedbackMessage(result.message);
    setFeedbackKind(result.feedbackKind);
  }, [retryLaboratoryAttemptAction]);

  const handleConfirmVoluntaryReset = useCallback(() => {
    setConfirmResetOpen(false);
    audioService.playSfx("click");
    const result = retryLaboratoryAttemptAction({ voluntaryRestart: true });
    setFeedbackMessage(result.message);
    setFeedbackKind(result.feedbackKind);
  }, [retryLaboratoryAttemptAction]);

  const handlePauseOverlayChange = useCallback(
    (isOpen: boolean) => {
      if (isOpen) {
        pauseLaboratoryChallengeAction();
      } else {
        resumeLaboratoryChallengeAction();
      }
    },
    [pauseLaboratoryChallengeAction, resumeLaboratoryChallengeAction],
  );

  const estimatedRoomScore = calculateLabScore(
    laboratory.rotationsUsed,
    laboratory.failedAttempts,
  );
  const recordedRoomScore = completedLevels.includes(4)
    ? levelScores[4]
    : estimatedRoomScore;

  const elapsedTimeText = formatElapsedTime(
    laboratory.startedAt,
    laboratory.completed ? laboratory.completedAt : nowMs,
  );

  const hudTelemetry = {
    roomNumber: 4 as const,
    roomName: "The Science Laboratory",
    roomScoreEstimate: recordedRoomScore,
    roomMaxScore: 100,
    objectiveLabel: "Rotations Left",
    objectiveValue: `${laboratory.rotationsRemaining} / ${LAB_MAX_ROTATIONS}`,
    elapsedTimeText,
    countdownLabel: "Security",
    countdownValue: laboratory.securityUnlocked ? "UNLOCKED" : "LOCKED",
    countdownUrgent: !laboratory.securityUnlocked,
    extraTelemetryChips: (
      <div className="flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-md bg-surface-container border border-outline-variant">
        <Radio
          size={14}
          className={simulation.targetReached ? "text-success" : "text-gold"}
          aria-hidden="true"
        />
        <span className="font-label text-label-sm text-on-surface-variant">
          Sensor:
        </span>
        <span
          className={`font-mono text-mono-sm ${
            simulation.targetReached ? "text-success font-bold" : "text-gold"
          }`}
        >
          {simulation.targetReached ? "ACTIVE" : "INACTIVE"}
        </span>
      </div>
    ),
    isRoomCompleted: laboratory.completed,
  };

  if (laboratory.completed && !inspectReadOnlyRoom) {
    const winningRotations =
      laboratory.winningRotations ?? laboratory.rotationsUsed;
    const excessRotations = Math.max(0, winningRotations - LAB_MINIMUM_ROTATIONS);
    const excessDeduction = excessRotations * LAB_EXCESS_ROTATION_PENALTY;
    const failDeduction = laboratory.failedAttempts * LAB_FAIL_PENALTY;
    const totalDeduction = excessDeduction + failDeduction;
    const progressPercent = getCompletionPercentage(completedLevels);

    return (
      <StageContainer
        scrimVariant="solid"
        showFog={false}
        header={
          <GameHud
            subtitle="Room 4 • The Science Laboratory Cleared"
            showReturnToMapInSettings
            showReturnToMapButton
            gameplayTelemetry={hudTelemetry}
          />
        }
        mainClassName="px-gutter-md md:px-gutter-xl py-gutter-lg md:py-gutter-xl justify-center"
      >
        <LevelCompletion
          completedLevel={4}
          roomTitle="SCIENCE LAB ESCAPED!"
          roomBadge="Room 4 of 4 Cleared • Security Deactivated"
          subtitle="You aligned the laboratory mirrors, powered the target sensor, and deactivated Eastervale Academy's main gate lockdown."
          pointsEarned={recordedRoomScore}
          summaryStatLabel="Rotations Used"
          summaryStatValue={`${winningRotations} (Min ${LAB_MINIMUM_ROTATIONS})`}
          wrongAnswersCount={excessRotations}
          wrongAnswerDeduction={excessDeduction}
          primaryPenaltyLabel="Excess Rotations"
          hintsUsedCount={laboratory.failedAttempts}
          hintDeduction={failDeduction}
          secondaryPenaltyLabel="Failed Attempts"
          totalDeductionAmount={totalDeduction}
          completionTimeFormatted={elapsedTimeText}
          totalScore={totalScore}
          progressPercent={progressPercent}
          nextRoomUnlockedLabel="Main School Gate Unlocked — Proceed to the Final Escape!"
          rewardBadgeText="All 4 Eastervale Academy security seals are broken."
          continueButtonLabel="Escape School"
          inspectReadOnlyLabel="Inspect Solved Lab (Read-Only)"
          isReviewMode={completedLevels.includes(4)}
          syncStatus={levelSyncStatus}
          syncError={levelSyncError}
          onRetrySync={() => void syncLevelCompletionAction(4)}
          onContinueAdventure={() => {
            audioService.playSfx("click");
            router.push("/escape");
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

  const lowRotations = laboratory.rotationsRemaining <= 2;

  return (
    <StageContainer
      scrimVariant="subtle"
      showFog={false}
      header={
        <GameHud
          subtitle="Room 4 • The Science Laboratory"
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
        <LabBackdrop securityUnlocked={laboratory.securityUnlocked} />
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-surface/80 via-surface/65 to-surface/90 pointer-events-none"
      />

      <div className="relative z-10 max-w-7xl w-full mx-auto px-gutter-md md:px-gutter-lg py-gutter-md md:py-gutter-lg flex-1 flex flex-col gap-gutter-md">
        {laboratory.completed && inspectReadOnlyRoom && (
          <div className="rounded-lg bg-success-container/60 border border-success/50 px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-sm text-on-success-container">
              Viewing <strong>Room 4: The Science Laboratory</strong> in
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

        {/* INTRODUCTION SCREEN */}
        {laboratory.challengeState === "INTRODUCTION" && !laboratory.completed && (
          <FadeIn>
            <Card
              variant="elevated"
              padding="lg"
              className="max-w-3xl mx-auto border-primary/45 shadow-[0_0_40px_rgba(168,85,247,0.22)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <Badge
                  variant="primary"
                  size="sm"
                  icon={<Sparkles size={13} aria-hidden="true" />}
                >
                  Room 4 • Final Security Chamber
                </Badge>
                <Badge
                  variant="gold"
                  size="sm"
                  icon={<KeyRound size={13} aria-hidden="true" />}
                >
                  Security Key Used
                </Badge>
              </div>

              <h1 className="font-display text-display-md-mobile sm:text-display-md text-on-surface">
                Laser Security System
              </h1>

              <p className="font-body text-body-md sm:text-body-lg text-on-surface-variant">
                {LAB_NARRATIVE.storyline}
              </p>

              <blockquote className="rounded-lg bg-surface-container-low border border-gold/40 p-gutter-md font-headline text-title-md text-on-surface">
                Objective: {LAB_NARRATIVE.objective}
              </blockquote>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
                <div className="rounded-md bg-surface-container-low border border-outline-variant p-gutter-sm">
                  <span className="font-mono text-mono-sm text-gold block">
                    8 Max Rotations
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    Each mirror click flips it 90° and uses 1 rotation.
                  </span>
                </div>
                <div className="rounded-md bg-surface-container-low border border-outline-variant p-gutter-sm">
                  <span className="font-mono text-mono-sm text-danger block">
                    Avoid Obstacles
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    Blocked beams stop cleanly—adjust mirrors while moves remain.
                  </span>
                </div>
                <div className="rounded-md bg-surface-container-low border border-outline-variant p-gutter-sm">
                  <span className="font-mono text-mono-sm text-success block">
                    Power Sensor [5,5]
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    Hit the target sensor to unlock the Main School Gate.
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
                  data-testid="lab-begin-btn"
                  onClick={() => {
                    audioService.playSfx("click");
                    beginLaboratoryChallengeAction();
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
        {laboratory.challengeState === "FAILED" && !laboratory.completed && (
          <LevelFailureOverlay
            iconKind="rotations"
            badgeText="Rotations Exhausted • 0 / 8 Left"
            title="SECURITY SYSTEM STILL LOCKED"
            description="No rotations remaining on this attempt. You used all 8 mirror flips without guiding the beam into the target sensor."
            penaltySummary={`Score Penalty: -${LAB_FAIL_PENALTY} Points (Failed Attempts: ${laboratory.failedAttempts})`}
            preservationNote="Classroom, Library, and Corridor scores remain safely saved. Retry restores the initial mirror angles and 8 rotations while keeping accumulated penalties."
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

        {/* MAIN 5x5 LASER PUZZLE + CONSOLE */}
        {laboratory.challengeState !== "INTRODUCTION" &&
          laboratory.challengeState !== "FAILED" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
              {/* Left 8 Cols: 5x5 Laser Grid */}
              <section
                aria-label="5 by 5 Laser Puzzle Grid"
                className="lg:col-span-8 rounded-xl bg-surface-container/92 backdrop-blur-md border border-primary/40 p-gutter-md sm:p-gutter-lg flex flex-col items-center gap-gutter-md shadow-[0_0_32px_rgba(168,85,247,0.2)]"
              >
                <div className="w-full flex flex-wrap items-center justify-between gap-gutter-sm">
                  <div>
                    <h1 className="font-headline text-headline-sm text-on-surface">
                      Laser Security Grid
                    </h1>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {LAB_NARRATIVE.objective}
                    </p>
                  </div>

                  <span
                    data-testid="lab-security-pill"
                    className={`inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded-full border font-mono text-mono-sm ${
                      laboratory.securityUnlocked
                        ? "bg-success-container text-on-success-container border-success/50"
                        : "bg-danger-container text-on-danger-container border-danger/50"
                    }`}
                  >
                    {laboratory.securityUnlocked ? (
                      <LockOpen size={15} aria-hidden="true" />
                    ) : (
                      <Lock size={15} aria-hidden="true" />
                    )}
                    <span>
                      SECURITY:{" "}
                      {laboratory.securityUnlocked ? "UNLOCKED" : "LOCKED"}
                    </span>
                  </span>
                </div>

                <LabLaserGrid
                  mirrorOrientations={laboratory.mirrorOrientations}
                  simulation={simulation}
                  disabled={
                    laboratory.completed ||
                    laboratory.challengeState !== "ACTIVE"
                  }
                  onRotateMirror={handleRotateMirror}
                  onNonMirrorClick={handleNonMirrorClick}
                />
              </section>

              {/* Right 4 Cols: Security Console */}
              <aside className="lg:col-span-4 flex flex-col gap-gutter-md">
                <Card
                  variant="default"
                  padding="lg"
                  className="border-outline-variant"
                >
                  <header className="flex items-center justify-between">
                    <h2 className="font-headline text-title-md text-on-surface">
                      Security Console
                    </h2>
                    <span className="font-mono text-mono-sm text-gold tabular-nums">
                      FINAL ROOM
                    </span>
                  </header>

                  {/* Remaining Rotations */}
                  <div className="rounded-lg bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-label text-label-lg text-on-surface">
                        Remaining Rotations
                      </span>
                      <span
                        data-testid="lab-rotations-remaining"
                        className={`font-mono text-mono-lg tabular-nums ${
                          lowRotations ? "text-danger" : "text-gold"
                        }`}
                      >
                        {laboratory.rotationsRemaining}
                      </span>
                    </div>
                    <ProgressIndicator
                      variant="bar"
                      value={laboratory.rotationsRemaining}
                      max={LAB_MAX_ROTATIONS}
                    />
                    <div className="flex items-center justify-between font-mono text-mono-sm text-on-surface-variant">
                      <span>Used: {laboratory.rotationsUsed}</span>
                      <span>Limit: {LAB_MAX_ROTATIONS}</span>
                    </div>
                    {lowRotations && !laboratory.completed && (
                      <span className="font-body text-body-sm text-warning flex items-center gap-1">
                        <AlertTriangle size={14} aria-hidden="true" />
                        Low rotations remaining!
                      </span>
                    )}
                  </div>

                  {/* Door & Target Sensor Status */}
                  <div className="grid grid-cols-2 gap-gutter-sm">
                    <div className="rounded-lg bg-surface-container-low border border-outline-variant p-gutter-sm flex flex-col">
                      <span className="font-label text-label-sm text-on-surface-variant">
                        Gate Lock
                      </span>
                      <span
                        data-testid="lab-lock-status"
                        className={`font-mono text-mono-sm ${
                          laboratory.securityUnlocked
                            ? "text-success"
                            : "text-on-danger-container"
                        }`}
                      >
                        {laboratory.securityUnlocked ? "UNLOCKED" : "LOCKED"}
                      </span>
                    </div>
                    <div className="rounded-lg bg-surface-container-low border border-outline-variant p-gutter-sm flex flex-col">
                      <span className="font-label text-label-sm text-on-surface-variant">
                        Target Sensor
                      </span>
                      <span
                        className={`font-mono text-mono-sm ${
                          simulation.targetReached ? "text-success" : "text-gold"
                        }`}
                      >
                        {simulation.targetReached ? "ACTIVE" : "INACTIVE"}
                      </span>
                    </div>
                  </div>

                  {/* Instructions */}
                  <div className="rounded-lg bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-on-primary-container uppercase tracking-wider">
                      Instructions
                    </span>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      Click or tap any mirror (<strong>M1</strong>,{" "}
                      <strong>M2</strong>, <strong>M3</strong>) to flip its 90°
                      angle and guide the beam around obstacles into the sensor
                      within {LAB_MAX_ROTATIONS} rotations.
                    </p>
                  </div>

                  {/* Live Feedback */}
                  <div
                    role="status"
                    aria-live="polite"
                    data-testid="lab-feedback"
                    className={`rounded-md px-gutter-sm py-gutter-xs border font-body text-body-sm ${getFeedbackClasses(feedbackKind)}`}
                  >
                    {feedbackMessage ??
                      "Rotate a mirror to redirect the red laser beam."}
                  </div>

                  {/* Voluntary Reset */}
                  {!laboratory.completed && (
                    <footer className="pt-gutter-xs border-t border-outline-variant">
                      <Button
                        type="button"
                        variant="secondary"
                        size="md"
                        fullWidth
                        data-testid="lab-reset-btn"
                        onClick={() => {
                          audioService.playSfx("click");
                          setConfirmResetOpen(true);
                        }}
                        leftIcon={<RotateCcw size={16} aria-hidden="true" />}
                      >
                        Reset Puzzle (-10 pts)
                      </Button>
                    </footer>
                  )}
                </Card>
              </aside>
            </div>
          )}
      </div>

      <ConfirmationModal
        open={confirmResetOpen}
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={handleConfirmVoluntaryReset}
        title="Reset Laser Puzzle?"
        description="Resetting an active attempt restores the initial mirror angles and 8 rotations AND applies a -10 point failed-attempt penalty."
        confirmLabel="Confirm Reset (-10 pts)"
        cancelLabel="Keep Adjusting"
        variant="danger"
      />
    </StageContainer>
  );
}
