"use client";

import { Suspense, useCallback, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { DoorOpen, Home, KeyRound } from "lucide-react";
import {
  GameHud,
  LevelStatusBadge,
  RouteGuard,
  SchoolMapCanvas,
} from "@/components/game";
import { StageContainer } from "@/components/layout";
import { Badge, Button, Card, Toast } from "@/components/ui";
import {
  LEVEL_METADATA_BY_ID,
  LEVEL_METADATA_BY_SLUG,
  LEVEL_METADATA_LIST,
} from "@/data";
import { audioService } from "@/services";
import { useGameStore } from "@/stores";
import type { LevelId, LevelMetadata, RoomVisualState } from "@/types";
import { getRoomVisualState } from "@/utils";

function getLockedRoomMessage(level: LevelMetadata): string {
  const previousLevel = LEVEL_METADATA_LIST.find((l) => l.id === level.id - 1);
  if (!previousLevel) {
    return `${level.name} is currently locked.`;
  }
  return `${level.name} is locked. Complete Room ${previousLevel.id}: ${previousLevel.name} first.`;
}

function SchoolMapContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const currentLevel = useGameStore((state) => state.currentLevel);
  const unlockedLevels = useGameStore((state) => state.unlockedLevels);
  const completedLevels = useGameStore((state) => state.completedLevels);
  const levelScores = useGameStore((state) => state.levelScores);
  const totalScore = useGameStore((state) => state.totalScore);
  const gameStatus = useGameStore((state) => state.gameStatus);
  const mainGateUnlocked = useGameStore((state) => state.mainGateUnlocked);
  const sessionSource = useGameStore((state) => state.sessionSource);
  const playAgainSameProfile = useGameStore(
    (state) => state.playAgainSameProfile,
  );
  const playAgainSameProfileAsync = useGameStore(
    (state) => state.playAgainSameProfileAsync,
  );
  const setCurrentLevel = useGameStore((state) => state.setCurrentLevel);

  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [dismissedLockedParam, setDismissedLockedParam] = useState<
    string | null
  >(null);

  const lockedParam = searchParams.get("locked");
  let lockedUrlNotice: string | null = null;
  if (
    lockedParam &&
    lockedParam !== dismissedLockedParam &&
    (lockedParam === "classroom" ||
      lockedParam === "library" ||
      lockedParam === "corridor" ||
      lockedParam === "laboratory")
  ) {
    const targetLevel = LEVEL_METADATA_BY_SLUG[lockedParam];
    if (targetLevel && !unlockedLevels.includes(targetLevel.id)) {
      lockedUrlNotice = getLockedRoomMessage(targetLevel);
    }
  }

  const activeNoticeMessage = noticeMessage ?? lockedUrlNotice;

  const levelStates: Record<LevelId, RoomVisualState> = {
    1: getRoomVisualState(1, currentLevel, unlockedLevels, completedLevels),
    2: getRoomVisualState(2, currentLevel, unlockedLevels, completedLevels),
    3: getRoomVisualState(3, currentLevel, unlockedLevels, completedLevels),
    4: getRoomVisualState(4, currentLevel, unlockedLevels, completedLevels),
  };

  const activeRoom = LEVEL_METADATA_BY_ID[currentLevel] ?? LEVEL_METADATA_BY_ID[1];

  const handleEnterLevel = useCallback(
    (level: LevelMetadata) => {
      if (!unlockedLevels.includes(level.id)) {
        audioService.playSfx("error");
        setNoticeMessage(getLockedRoomMessage(level));
        return;
      }
      audioService.playSfx("click");
      setCurrentLevel(level.id);
      router.push(`/game/${level.slug}`);
    },
    [unlockedLevels, setCurrentLevel, router],
  );

  const handleSelectLockedLevel = useCallback((level: LevelMetadata) => {
    audioService.playSfx("error");
    setNoticeMessage(getLockedRoomMessage(level));
  }, []);

  const handleSelectExitGate = useCallback(() => {
    if (completedLevels.length < LEVEL_METADATA_LIST.length) {
      audioService.playSfx("error");
      setNoticeMessage(
        `Main Exit Gate is sealed (${completedLevels.length}/4 rooms cleared). Complete Classroom, Library, Corridor, and Science Laboratory to escape.`,
      );
      return;
    }
    audioService.playSfx("click");
    if (gameStatus === "completed") {
      router.push("/results");
      return;
    }
    router.push("/escape");
  }, [completedLevels.length, gameStatus, router]);

  return (
    <StageContainer
      scrimVariant="subtle"
      showFog={false}
      header={<GameHud />}
      mainClassName="max-w-7xl w-full mx-auto px-gutter-md md:px-gutter-xl py-gutter-md md:py-gutter-lg"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        {/* Left: Interactive Campus Map (8 cols) */}
        <div className="lg:col-span-8 flex flex-col">
          <SchoolMapCanvas
            levels={LEVEL_METADATA_LIST}
            levelStates={levelStates}
            currentLevel={currentLevel}
            completedCount={completedLevels.length}
            onEnterLevel={handleEnterLevel}
            onSelectLockedLevel={handleSelectLockedLevel}
            onSelectExitGate={handleSelectExitGate}
          />
        </div>

        {/* Right: Current Objective & Escape Route Panel (4 cols) */}
        <aside className="lg:col-span-4 flex flex-col gap-gutter-lg justify-between">
          <Card variant="default" padding="lg" className="border-primary/40">
            <div className="flex items-center justify-between gap-gutter-sm">
              <Badge variant="primary" size="sm">
                Current Objective
              </Badge>
              <span className="font-mono text-mono-sm text-gold tabular-nums">
                MAX {activeRoom.maxScore} PTS
              </span>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-md text-on-surface">
                Level {activeRoom.id}: {activeRoom.name}
              </h2>
              <p className="font-body text-body-md text-on-surface-variant">
                {activeRoom.description}
              </p>
            </div>

            <div className="rounded-lg bg-surface-container-low border border-outline-variant p-gutter-md flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-sm text-on-surface-variant">
                Reward
              </span>
              <span className="font-body text-body-sm text-gold flex items-center gap-gutter-xs text-right">
                <KeyRound size={16} aria-hidden="true" />
                <span>{activeRoom.rewardLabel}</span>
              </span>
            </div>

            <div className="pt-gutter-sm border-t border-outline-variant flex flex-col gap-gutter-xs">
              {gameStatus === "completed" ? (
                <>
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    fullWidth
                    onClick={() => {
                      audioService.playSfx("click");
                      router.push("/results");
                    }}
                    leftIcon={<DoorOpen size={20} aria-hidden="true" />}
                  >
                    View Final Results ({totalScore}/400)
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    fullWidth
                    onClick={() => {
                      audioService.playSfx("click");
                      if (sessionSource === "server") {
                        void playAgainSameProfileAsync();
                      } else {
                        playAgainSameProfile();
                      }
                    }}
                  >
                    Play Again
                  </Button>
                </>
              ) : mainGateUnlocked || completedLevels.length >= 4 ? (
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  fullWidth
                  onClick={() => {
                    audioService.playSfx("click");
                    router.push("/escape");
                  }}
                  leftIcon={<DoorOpen size={20} aria-hidden="true" />}
                >
                  Escape School
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  fullWidth
                  onClick={() => handleEnterLevel(activeRoom)}
                  leftIcon={<DoorOpen size={20} aria-hidden="true" />}
                >
                  Enter Room
                </Button>
              )}
            </div>
          </Card>

          {/* Escape Route List */}
          <Card variant="low" padding="lg">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h3 className="font-headline text-title-md text-on-surface">
                Escape Route
              </h3>
              <button
                type="button"
                onClick={() => {
                  audioService.playSfx("click");
                  router.push("/");
                }}
                className="inline-flex items-center gap-1 font-label text-label-sm text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                <Home size={14} aria-hidden="true" />
                <span>Return to Home</span>
              </button>
            </div>

            <ol className="flex flex-col gap-gutter-sm">
              {LEVEL_METADATA_LIST.map((level) => {
                const state = levelStates[level.id];
                const isLocked = state === "locked";
                return (
                  <li key={level.id}>
                    <button
                      type="button"
                      onClick={() =>
                        isLocked
                          ? handleSelectLockedLevel(level)
                          : handleEnterLevel(level)
                      }
                      className={`w-full flex items-center justify-between p-gutter-sm rounded-md border transition-colors duration-state-change cursor-pointer ${
                        state === "active"
                          ? "bg-primary-container/30 border-primary/40 text-on-surface"
                          : state === "completed"
                            ? "bg-success-container/25 border-success/40 text-on-surface"
                            : "bg-surface-container border-outline-variant text-on-surface-variant hover:border-outline"
                      }`}
                    >
                      <span className="font-label text-label-lg">
                        {level.id}. {level.shortName}
                      </span>
                      <div className="flex items-center gap-gutter-xs">
                        {state === "completed" && (
                          <span className="font-mono text-mono-sm text-gold tabular-nums">
                            {levelScores[level.id]}/100
                          </span>
                        )}
                        <LevelStatusBadge state={state} />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ol>
          </Card>
        </aside>
      </div>

      <Toast
        open={Boolean(activeNoticeMessage)}
        variant="warning"
        message={activeNoticeMessage ?? ""}
        onDismiss={() => {
          setNoticeMessage(null);
          if (lockedParam) {
            setDismissedLockedParam(lockedParam);
          }
        }}
        autoDismissMs={5500}
      />
    </StageContainer>
  );
}

export default function SchoolMapPage() {
  return (
    <RouteGuard requireRegistration requireIntro>
      <Suspense
        fallback={
          <div className="min-h-dvh w-full bg-surface text-on-surface flex items-center justify-center p-gutter-lg font-mono text-mono-sm text-on-surface-variant">
            Loading Oakridge High School Map...
          </div>
        }
      >
        <SchoolMapContent />
      </Suspense>
    </RouteGuard>
  );
}
