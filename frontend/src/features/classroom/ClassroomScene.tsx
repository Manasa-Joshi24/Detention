"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookMarked,
  CheckCircle2,
  DoorOpen,
  FileText,
  KeyRound,
  Lock,
  LockOpen,
  NotebookPen,
} from "lucide-react";
import { FadeIn } from "@/components/animations";
import { GameHud, LevelCompletion } from "@/components/game";
import { StageContainer } from "@/components/layout";
import { Badge, Button } from "@/components/ui";
import { CLASSROOM_RIDDLE_BY_ID } from "@/data";
import {
  calculateClassroomScore,
  formatElapsedTime,
  getRemainingRiddlesCount,
} from "@/engine";
import { useHydrated } from "@/hooks";
import { audioService } from "@/services";
import { useGameStore } from "@/stores";
import type {
  ClassroomActionResult,
  ClassroomFeedbackKind,
  ClassroomHintId,
  ClassroomHotspotId,
} from "@/types";
import { getCompletionPercentage } from "@/utils";
import { ClassroomBackdrop } from "./ClassroomBackdrop";
import { RiddlePanel } from "./RiddlePanel";
import { DynamicClassroomScene } from "./DynamicClassroomScene";

export function ClassroomScene() {
  const router = useRouter();
  const hydrated = useHydrated();
  const panelSectionRef = useRef<HTMLElement | null>(null);

  const classroom = useGameStore((state) => state.classroom);
  const completedLevels = useGameStore((state) => state.completedLevels);
  const levelSyncStatus = useGameStore((state) => state.levelSyncStatus[1]);
  const levelSyncError = useGameStore((state) => state.levelSyncErrors[1]);
  const syncLevelCompletionAction = useGameStore(
    (state) => state.syncLevelCompletionAction,
  );
  const levelScores = useGameStore((state) => state.levelScores);
  const totalScore = useGameStore((state) => state.totalScore);

  const enterClassroom = useGameStore((state) => state.enterClassroom);
  const setClassroomHotspot = useGameStore((state) => state.setClassroomHotspot);
  const inspectClassroomClueAction = useGameStore(
    (state) => state.inspectClassroomClueAction,
  );
  const submitClassroomAnswerAction = useGameStore(
    (state) => state.submitClassroomAnswerAction,
  );
  const revealClassroomHintAction = useGameStore(
    (state) => state.revealClassroomHintAction,
  );
  const openTeacherDrawerAction = useGameStore(
    (state) => state.openTeacherDrawerAction,
  );
  const collectClassroomKeyAction = useGameStore(
    (state) => state.collectClassroomKeyAction,
  );
  const unlockClassroomDoorAction = useGameStore(
    (state) => state.unlockClassroomDoorAction,
  );

  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [feedbackKind, setFeedbackKind] =
    useState<ClassroomFeedbackKind>("info");
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [inspectReadOnlyRoom, setInspectReadOnlyRoom] = useState(false);

  useEffect(() => {
    if (!hydrated) return;
    enterClassroom();
  }, [hydrated, enterClassroom]);

  useEffect(() => {
    if (!hydrated || classroom.completed) return;
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [hydrated, classroom.completed]);

  const applyFeedback = useCallback((result: ClassroomActionResult) => {
    setFeedbackMessage(result.message);
    setFeedbackKind(result.feedbackKind);
  }, []);

  const focusMobilePanel = useCallback(() => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      panelSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, []);

  const handleSelectRiddle = useCallback(
    (riddleId: ClassroomHotspotId) => {
      audioService.playSfx("click");
      const result = inspectClassroomClueAction(riddleId);
      applyFeedback(result);
      focusMobilePanel();
    },
    [inspectClassroomClueAction, applyFeedback, focusMobilePanel],
  );

  const handleSubmitAnswer = useCallback(
    (riddleId: ClassroomHotspotId, rawAnswer: string) => {
      const result = submitClassroomAnswerAction(riddleId, rawAnswer);
      applyFeedback(result);
      if (result.ok) {
        audioService.playSfx(
          result.state.drawerUnlocked && classroom.solvedIds.length < 3
            ? "unlock"
            : "correct",
        );
      } else {
        audioService.playSfx("error");
      }
      return result.ok;
    },
    [
      submitClassroomAnswerAction,
      applyFeedback,
      classroom.solvedIds.length,
    ],
  );

  const handleRevealHint = useCallback(
    (riddleId: ClassroomHintId) => {
      audioService.playSfx("hint");
      const result = revealClassroomHintAction(riddleId);
      applyFeedback(result);
    },
    [revealClassroomHintAction, applyFeedback],
  );

  const handleOpenDrawer = useCallback(() => {
    const result = openTeacherDrawerAction();
    applyFeedback(result);
    audioService.playSfx(result.ok ? "drawer" : "error");
    focusMobilePanel();
  }, [openTeacherDrawerAction, applyFeedback, focusMobilePanel]);

  const handleCollectKey = useCallback(() => {
    const result = collectClassroomKeyAction();
    applyFeedback(result);
    audioService.playSfx(result.ok ? "key" : "error");
    focusMobilePanel();
  }, [collectClassroomKeyAction, applyFeedback, focusMobilePanel]);

  const handleUnlockDoor = useCallback(() => {
    const result = unlockClassroomDoorAction();
    applyFeedback(result);
    if (result.ok) {
      audioService.playSfx("victory");
      setInspectReadOnlyRoom(false);
    } else {
      audioService.playSfx("error");
      focusMobilePanel();
    }
  }, [unlockClassroomDoorAction, applyFeedback, focusMobilePanel]);

  const estimatedRoomScore = calculateClassroomScore(
    classroom.wrongAnswers,
    classroom.hintedIds.length,
  );
  const recordedRoomScore = completedLevels.includes(1)
    ? levelScores[1]
    : estimatedRoomScore;

  const elapsedTimeText = formatElapsedTime(
    classroom.startedAt,
    classroom.completed ? classroom.completedAt : nowMs,
  );

  if (classroom.puzzleVersion === "dynamic") {
    return <DynamicClassroomScene />;
  }

  const hudTelemetry = {
    roomNumber: 1 as const,
    roomName: "The Classroom",
    roomScoreEstimate: recordedRoomScore,
    roomMaxScore: 100,
    objectiveLabel: "Riddles",
    objectiveValue: `${classroom.solvedIds.length} / 3`,
    elapsedTimeText,
    isRoomCompleted: classroom.completed,
  };

  if (classroom.completed && !inspectReadOnlyRoom) {
    const hintsCount = classroom.hintedIds.length;
    const progressPercent = getCompletionPercentage(completedLevels);

    return (
      <StageContainer
        scrimVariant="solid"
        showFog={false}
        header={
          <GameHud
            subtitle="Room 1 • The Classroom Cleared"
            showReturnToMapInSettings
            showReturnToMapButton
            gameplayTelemetry={hudTelemetry}
          />
        }
        mainClassName="px-gutter-md md:px-gutter-xl py-gutter-lg md:py-gutter-xl justify-center"
      >
        <LevelCompletion
          completedLevel={1}
          roomTitle="Classroom Escaped!"
          roomBadge="Room 1 of 4 Cleared"
          subtitle="You solved all three classroom riddles, unlocked the teacher's drawer, claimed the Classroom Key, and slipped out into Eastervale Academy's dark hallway."
          pointsEarned={recordedRoomScore}
          wrongAnswersCount={classroom.wrongAnswers}
          wrongAnswerDeduction={classroom.wrongAnswers * 5}
          hintsUsedCount={hintsCount}
          hintDeduction={hintsCount * 5}
          primaryPenaltyLabel={`Incorrect Submissions (${classroom.wrongAnswers})`}
          secondaryPenaltyLabel={`Hints Used (${hintsCount})`}
          completionTimeFormatted={elapsedTimeText}
          totalScore={totalScore}
          progressPercent={progressPercent}
          nextRoomUnlockedLabel="Level 2: The Library is now open on the school map."
          rewardBadgeText="Classroom Key stored in your persistent inventory."
          isReviewMode={completedLevels.includes(1)}
          syncStatus={levelSyncStatus}
          syncError={levelSyncError}
          onRetrySync={() => void syncLevelCompletionAction(1)}
          skipContinueTransition
          onContinueAdventure={() => {
            const { completedLevels, unlockedLevels } = useGameStore.getState();
            if (!completedLevels.includes(1) || !unlockedLevels.includes(2)) return;
            audioService.playSfx("click");
            router.push("/game/library");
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

  const remainingRiddles = getRemainingRiddlesCount(classroom);
  const hotspotFocus = (id: ClassroomHotspotId) =>
    classroom.activeHotspot === id;

  return (
    <StageContainer
      scrimVariant="subtle"
      showFog={false}
      header={
        <GameHud
          subtitle="Room 1 • The Classroom"
          showReturnToMapInSettings
          showReturnToMapButton
          gameplayTelemetry={hudTelemetry}
        />
      }
      mainClassName="max-w-7xl w-full mx-auto px-gutter-md md:px-gutter-xl py-gutter-md md:py-gutter-lg"
    >
      {classroom.completed && inspectReadOnlyRoom && (
        <div className="mb-gutter-md rounded-lg bg-success-container/50 border border-success/50 px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
          <span className="font-body text-body-sm text-on-success-container">
            Viewing <strong>Room 1: The Classroom</strong> in read-only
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

      <FadeIn>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
          {/* Left 8 Cols: Interactive Point-and-Click Classroom Scene */}
          <div className="lg:col-span-8 flex flex-col gap-gutter-md">
            <section
              aria-label="Interactive Classroom Scene"
              className="relative w-full aspect-[16/10] rounded-xl overflow-hidden border border-outline-variant bg-surface-container-low shadow-[0_0_40px_rgba(9,8,20,0.65)]"
            >
              <ClassroomBackdrop
                solvedIds={classroom.solvedIds}
                drawerUnlocked={classroom.drawerUnlocked}
                drawerOpened={classroom.drawerOpened}
                keyCollected={classroom.keyCollected}
                doorUnlocked={classroom.doorUnlocked}
                activeHotspot={classroom.activeHotspot}
              />

              {/* Subtle Top Scene Status Banner */}
              <div className="hidden sm:flex absolute top-gutter-sm left-gutter-sm z-10 items-center gap-gutter-xs pointer-events-none">
                <Badge variant="neutral" size="sm">
                  Room 204 • Midnight
                </Badge>
                {remainingRiddles > 0 ? (
                  <Badge variant="gold" size="sm">
                    {remainingRiddles} riddle{remainingRiddles === 1 ? "" : "s"}{" "}
                    remaining
                  </Badge>
                ) : !classroom.drawerOpened ? (
                  <Badge variant="success" size="sm">
                    Drawer Unlocked!
                  </Badge>
                ) : !classroom.keyCollected ? (
                  <Badge variant="gold" size="sm">
                    Collect Key!
                  </Badge>
                ) : (
                  <Badge variant="success" size="sm">
                    Door Ready!
                  </Badge>
                )}
              </div>

              {/* 1. Hotspot: Blackboard */}
              <button
                type="button"
                data-testid="hotspot-blackboard"
                onClick={() => handleSelectRiddle("blackboard")}
                aria-label={`Inspect Blackboard riddle (${classroom.solvedIds.includes("blackboard") ? "Solved" : "Unsolved"})`}
                className={`group absolute left-[26.5%] top-[14.2%] w-[33.6%] h-[27%] rounded-lg transition-all duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold cursor-pointer flex items-end justify-center pb-1.5 ${
                  hotspotFocus("blackboard")
                    ? "ring-2 ring-primary bg-primary/15"
                    : classroom.solvedIds.includes("blackboard")
                      ? "hover:bg-success/10 ring-1 ring-success/40"
                      : "hover:bg-primary/15 ring-1 ring-primary/40 animate-pulse"
                }`}
              >
                <span className="px-2 py-0.5 rounded-full bg-surface/90 border border-outline-variant font-label text-label-sm text-on-surface shadow-sm inline-flex items-center gap-1">
                  {classroom.solvedIds.includes("blackboard") ? (
                    <CheckCircle2
                      size={13}
                      className="text-success"
                      aria-hidden="true"
                    />
                  ) : (
                    <FileText
                      size={13}
                      className="text-primary"
                      aria-hidden="true"
                    />
                  )}
                  <span className="hidden sm:inline">Blackboard</span>
                </span>
              </button>

              {/* 2. Hotspot: Student Notebook */}
              <button
                type="button"
                data-testid="hotspot-notebook"
                onClick={() => handleSelectRiddle("notebook")}
                aria-label={`Inspect Student Notebook riddle (${(classroom.solvedIds as string[]).includes("notebook") ? "Solved" : "Unsolved"})`}
                className={`group absolute left-[10.8%] top-[57.5%] w-[14.2%] h-[14.5%] min-w-[44px] min-h-[44px] rounded-lg transition-all duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold cursor-pointer flex items-end justify-center pb-1 ${
                  hotspotFocus("notebook")
                    ? "ring-2 ring-primary bg-primary/20"
                    : (classroom.solvedIds as string[]).includes("notebook")
                      ? "hover:bg-success/10 ring-1 ring-success/40"
                      : "hover:bg-primary/20 ring-1 ring-secondary/50"
                }`}
              >
                <span className="px-2 py-0.5 rounded-full bg-surface/90 border border-outline-variant font-label text-label-sm text-on-surface inline-flex items-center gap-1 whitespace-nowrap">
                  {(classroom.solvedIds as string[]).includes("notebook") ? (
                    <CheckCircle2
                      size={13}
                      className="text-success"
                      aria-hidden="true"
                    />
                  ) : (
                    <NotebookPen
                      size={13}
                      className="text-secondary"
                      aria-hidden="true"
                    />
                  )}
                  <span className="hidden sm:inline">Notebook</span>
                </span>
              </button>

              {/* 3. Hotspot: School Textbook */}
              <button
                type="button"
                data-testid="hotspot-textbook"
                onClick={() => handleSelectRiddle("textbook")}
                aria-label={`Inspect School Textbook riddle (${(classroom.solvedIds as string[]).includes("textbook") ? "Solved" : "Unsolved"})`}
                className={`group absolute left-[38.6%] top-[57.5%] w-[15%] h-[15%] min-w-[44px] min-h-[44px] rounded-lg transition-all duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold cursor-pointer flex items-end justify-center pb-1 ${
                  hotspotFocus("textbook")
                    ? "ring-2 ring-primary bg-primary/20"
                    : (classroom.solvedIds as string[]).includes("textbook")
                      ? "hover:bg-success/10 ring-1 ring-success/40"
                      : "hover:bg-primary/20 ring-1 ring-primary/50"
                }`}
              >
                <span className="px-2 py-0.5 rounded-full bg-surface/90 border border-outline-variant font-label text-label-sm text-on-surface inline-flex items-center gap-1 whitespace-nowrap">
                  {(classroom.solvedIds as string[]).includes("textbook") ? (
                    <CheckCircle2
                      size={13}
                      className="text-success"
                      aria-hidden="true"
                    />
                  ) : (
                    <BookMarked
                      size={13}
                      className="text-primary"
                      aria-hidden="true"
                    />
                  )}
                  <span className="hidden sm:inline">Textbook</span>
                </span>
              </button>

              {/* 4. Hotspot: Teacher's Locked Drawer */}
              <button
                type="button"
                data-testid="hotspot-drawer"
                onClick={handleOpenDrawer}
                aria-label={
                  classroom.drawerOpened
                    ? "Teacher's Drawer (Open)"
                    : classroom.drawerUnlocked
                      ? "Open Teacher's Unlocked Drawer"
                      : "Teacher's Locked Drawer"
                }
                className={`group absolute left-[66.5%] top-[66.5%] w-[19%] h-[17%] min-w-[44px] min-h-[44px] rounded-lg transition-all duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold cursor-pointer flex items-end justify-center pb-1 ${
                  hotspotFocus("drawer")
                    ? "ring-2 ring-gold bg-gold/15"
                    : classroom.drawerUnlocked && !classroom.drawerOpened
                      ? "ring-2 ring-gold bg-gold/15 animate-pulse"
                      : "hover:bg-surface-container-high/30 ring-1 ring-outline/50"
                }`}
              >
                <span className="px-2 py-0.5 rounded-full bg-surface/90 border border-outline-variant font-label text-label-sm text-on-surface inline-flex items-center gap-1 whitespace-nowrap">
                  {classroom.drawerOpened ? (
                    <LockOpen
                      size={13}
                      className="text-success"
                      aria-hidden="true"
                    />
                  ) : classroom.drawerUnlocked ? (
                    <LockOpen
                      size={13}
                      className="text-gold"
                      aria-hidden="true"
                    />
                  ) : (
                    <Lock
                      size={13}
                      className="text-on-surface-variant"
                      aria-hidden="true"
                    />
                  )}
                  <span className="hidden sm:inline">
                    {classroom.drawerOpened
                      ? "Drawer Open"
                      : classroom.drawerUnlocked
                        ? "Open Drawer"
                        : "Drawer"}
                  </span>
                </span>
              </button>

              {/* 5. Hotspot: Revealed Classroom Key inside Open Drawer */}
              {classroom.drawerOpened && !classroom.keyCollected && (
                <button
                  type="button"
                  data-testid="hotspot-key"
                  onClick={handleCollectKey}
                  aria-label="Collect glowing Classroom Key"
                  className="absolute left-[71%] top-[59%] w-[10%] h-[12%] min-w-[44px] min-h-[44px] rounded-full ring-2 ring-gold bg-gold/25 shadow-[0_0_24px_rgba(251,191,36,0.7)] hover:scale-105 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-on-surface cursor-pointer flex items-end justify-center pb-0.5 z-10"
                >
                  <span className="px-2 py-0.5 rounded-full bg-gold text-on-gold-container font-label text-label-sm font-bold inline-flex items-center gap-1 whitespace-nowrap shadow">
                    <KeyRound size={12} aria-hidden="true" />
                    <span>Take Key</span>
                  </span>
                </button>
              )}

              {/* 6. Hotspot: Classroom Exit Door */}
              <button
                type="button"
                data-testid="hotspot-door"
                onClick={handleUnlockDoor}
                aria-label={
                  classroom.keyCollected
                    ? "Unlock Classroom Exit Door"
                    : "Classroom Exit Door (Locked)"
                }
                className={`group absolute left-[79%] top-[16%] w-[15.6%] h-[51%] min-w-[44px] min-h-[44px] rounded-lg transition-all duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold cursor-pointer flex items-end justify-center pb-2 ${
                  hotspotFocus("door")
                    ? "ring-2 ring-gold bg-gold/15"
                    : classroom.keyCollected && !classroom.completed
                      ? "ring-2 ring-gold bg-gold/15 animate-pulse"
                      : "hover:bg-surface-container-high/25 ring-1 ring-outline/40"
                }`}
              >
                <span className="px-2 py-0.5 rounded-full bg-surface/90 border border-outline-variant font-label text-label-sm text-on-surface inline-flex items-center gap-1 whitespace-nowrap">
                  <DoorOpen
                    size={13}
                    className={
                      classroom.keyCollected
                        ? "text-gold"
                        : "text-on-surface-variant"
                    }
                    aria-hidden="true"
                  />
                  <span className="hidden sm:inline">
                    {classroom.keyCollected ? "Unlock Door" : "Exit Door"}
                  </span>
                </span>
              </button>
            </section>

            {/* Touch-Friendly Hotspot Strip (Visible on Mobile & Compact Tablet Viewports) */}
            <section
              aria-label="Classroom interactive objects quick bar"
              className="grid grid-cols-2 sm:grid-cols-3 gap-gutter-sm"
            >
              {(["blackboard", "notebook", "textbook"] as const).map((id) => {
                const def = CLASSROOM_RIDDLE_BY_ID[id];
                const solved = (classroom.solvedIds as string[]).includes(id);
                const selected = classroom.activeHotspot === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSelectRiddle(id)}
                    className={`min-h-[46px] px-gutter-sm py-gutter-xs rounded-md border flex items-center justify-between gap-1 text-left transition-colors cursor-pointer ${
                      selected
                        ? "bg-primary-container/60 border-primary text-on-surface"
                        : solved
                          ? "bg-success-container/35 border-success/45 text-on-surface"
                          : "bg-surface-container border-outline-variant hover:border-primary text-on-surface"
                    }`}
                  >
                    <span className="font-label text-label-sm truncate">
                      {def.objectName}
                    </span>
                    {solved ? (
                      <CheckCircle2
                        size={15}
                        className="text-success shrink-0"
                        aria-hidden="true"
                      />
                    ) : (
                      <span className="font-mono text-mono-sm text-gold shrink-0">
                        ?
                      </span>
                    )}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={handleOpenDrawer}
                className={`min-h-[46px] px-gutter-sm py-gutter-xs rounded-md border flex items-center justify-between gap-1 text-left transition-colors cursor-pointer ${
                  classroom.drawerUnlocked && !classroom.drawerOpened
                    ? "bg-gold-container/55 border-gold text-on-surface"
                    : "bg-surface-container border-outline-variant hover:border-primary text-on-surface"
                }`}
              >
                <span className="font-label text-label-sm truncate">
                  Teacher&apos;s Drawer
                </span>
                {classroom.drawerOpened ? (
                  <LockOpen
                    size={15}
                    className="text-success shrink-0"
                    aria-hidden="true"
                  />
                ) : (
                  <Lock
                    size={15}
                    className={
                      classroom.drawerUnlocked
                        ? "text-gold shrink-0"
                        : "text-on-surface-variant shrink-0"
                    }
                    aria-hidden="true"
                  />
                )}
              </button>

              {classroom.drawerOpened && (
                <button
                  type="button"
                  onClick={handleCollectKey}
                  className={`min-h-[46px] px-gutter-sm py-gutter-xs rounded-md border flex items-center justify-between gap-1 text-left transition-colors cursor-pointer ${
                    classroom.keyCollected
                      ? "bg-success-container/35 border-success/45 text-on-surface"
                      : "bg-gold-container/65 border-gold text-gold shadow-[0_0_16px_rgba(251,191,36,0.3)]"
                  }`}
                >
                  <span className="font-label text-label-sm truncate">
                    {classroom.keyCollected
                      ? "Key Collected"
                      : "Take Classroom Key"}
                  </span>
                  <KeyRound size={15} className="shrink-0" aria-hidden="true" />
                </button>
              )}

              <button
                type="button"
                onClick={handleUnlockDoor}
                className={`min-h-[46px] px-gutter-sm py-gutter-xs rounded-md border flex items-center justify-between gap-1 text-left transition-colors cursor-pointer ${
                  classroom.keyCollected
                    ? "bg-primary-container/70 border-gold text-on-surface"
                    : "bg-surface-container border-outline-variant hover:border-primary text-on-surface"
                }`}
              >
                <span className="font-label text-label-sm truncate">
                  {classroom.keyCollected ? "Unlock Exit Door" : "Exit Door"}
                </span>
                <DoorOpen
                  size={15}
                  className={
                    classroom.keyCollected
                      ? "text-gold shrink-0"
                      : "text-on-surface-variant shrink-0"
                  }
                  aria-hidden="true"
                />
              </button>
            </section>
          </div>

          {/* Right 4 Cols: Investigation / Riddle Panel */}
          <aside ref={panelSectionRef} className="lg:col-span-4 flex flex-col">
            <RiddlePanel
              classroom={classroom}
              activeHotspot={classroom.activeHotspot}
              feedbackMessage={feedbackMessage}
              feedbackKind={feedbackKind}
              onClosePanel={() => {
                audioService.playSfx("click");
                setClassroomHotspot(null);
              }}
              onSelectRiddle={handleSelectRiddle}
              onSubmitAnswer={handleSubmitAnswer}
              onRevealHint={handleRevealHint}
              onOpenDrawer={handleOpenDrawer}
              onCollectKey={handleCollectKey}
              onUnlockDoor={handleUnlockDoor}
            />
          </aside>
        </div>
      </FadeIn>
    </StageContainer>
  );
}
