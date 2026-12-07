"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import {
  HelpCircle,
  History,
  MoonStar,
  Music,
  Play,
  Trophy,
  VolumeX,
} from "lucide-react";
import { FadeIn, MidnightClock } from "@/components/animations";
import { HudHeader, StageContainer } from "@/components/layout";
import { Button } from "@/components/ui";
import { LEVEL_METADATA_BY_ID } from "@/data";
import { useHydrated } from "@/hooks";
import { audioService } from "@/services";
import { useGameStore } from "@/stores";
import {
  formatScoreDisplay,
  getResumeRoute,
  hasActiveUnfinishedSession,
  hasRegisteredSession,
} from "@/utils";
import { ConfirmationModal } from "./ConfirmationModal";
import { SCHOOL_MIDNIGHT_BACKDROP_DATA_URI } from "./SchoolMidnightBackdrop";

export function WelcomeScreen() {
  const router = useRouter();
  const hydrated = useHydrated();
  const sessionId = useGameStore((state) => state.sessionId);
  const playerName = useGameStore((state) => state.playerName);
  const introCompleted = useGameStore((state) => state.introCompleted);
  const currentLevel = useGameStore((state) => state.currentLevel);
  const totalScore = useGameStore((state) => state.totalScore);
  const gameStatus = useGameStore((state) => state.gameStatus);
  const mainGateUnlocked = useGameStore((state) => state.mainGateUnlocked);
  const finalResult = useGameStore((state) => state.finalResult);
  const classroom = useGameStore((state) => state.classroom);
  const library = useGameStore((state) => state.library);
  const corridor = useGameStore((state) => state.corridor);
  const laboratory = useGameStore((state) => state.laboratory);
  const soundPreferences = useGameStore((state) => state.soundPreferences);
  const toggleMusic = useGameStore((state) => state.toggleMusic);
  const resetProgress = useGameStore((state) => state.resetProgress);

  const [confirmNewGameOpen, setConfirmNewGameOpen] = useState(false);

  // Guard persisted LocalStorage preferences behind hydration so SSR and initial render match.
  const musicEnabled = hydrated ? soundPreferences.musicEnabled : true;
  const hasSavedSession =
    hydrated &&
    hasRegisteredSession({
      sessionId,
      playerName,
      gameStatus,
    });
  const hasUnfinishedSession =
    hydrated &&
    hasActiveUnfinishedSession({
      sessionId,
      playerName,
      gameStatus,
    });

  const handleToggleMusic = useCallback(() => {
    audioService.playSfx("click");
    toggleMusic();
  }, [toggleMusic]);

  const handleStartGame = useCallback(() => {
    audioService.playSfx("click");
    if (hasUnfinishedSession) {
      setConfirmNewGameOpen(true);
      return;
    }
    if (hasSavedSession) {
      resetProgress();
    }
    router.push("/register");
  }, [hasUnfinishedSession, hasSavedSession, resetProgress, router]);

  const handleContinueGame = useCallback(() => {
    if (!hasSavedSession) return;
    audioService.playSfx("click");

    const baseRoute = getResumeRoute({
      sessionId,
      playerName,
      gameStatus,
      introCompleted,
      mainGateUnlocked,
      finalResult,
    });

    if (baseRoute !== "/map") {
      router.push(baseRoute);
      return;
    }

    const activeRoomStarted =
      (currentLevel === 1 && classroom.startedAt !== null) ||
      (currentLevel === 2 && library.startedAt !== null) ||
      (currentLevel === 3 && corridor.startedAt !== null) ||
      (currentLevel === 4 && laboratory.startedAt !== null);

    if (activeRoomStarted) {
      const slug = LEVEL_METADATA_BY_ID[currentLevel].slug;
      router.push(`/game/${slug}`);
      return;
    }

    router.push("/map");
  }, [
    hasSavedSession,
    sessionId,
    playerName,
    gameStatus,
    introCompleted,
    mainGateUnlocked,
    finalResult,
    currentLevel,
    classroom.startedAt,
    library.startedAt,
    corridor.startedAt,
    laboratory.startedAt,
    router,
  ]);

  return (
    <StageContainer
      scrimVariant="hero"
      showFog
      fogIntensity="medium"
      backgroundImage={SCHOOL_MIDNIGHT_BACKDROP_DATA_URI}
      className="min-h-dvh"
      mainClassName="items-center justify-end md:justify-center px-gutter-md md:px-gutter-xl pb-gutter-xl pt-gutter-lg md:py-gutter-xl text-center"
      header={
        <HudHeader
          variant="minimal"
          leftSlot={
            <>
              <MidnightClock
                timeText="12:00 AM"
                size="sm"
                className="md:hidden"
              />
              <MidnightClock
                timeText="12:00 AM"
                size="md"
                className="hidden md:inline-flex"
              />
            </>
          }
          rightSlot={
            <button
              type="button"
              onClick={handleToggleMusic}
              aria-label={
                musicEnabled
                  ? "Toggle background music (currently on)"
                  : "Toggle background music (currently muted)"
              }
              aria-pressed={!musicEnabled}
              className="inline-flex items-center justify-center w-11 h-11 md:w-auto md:min-h-[44px] md:px-gutter-md md:gap-gutter-sm rounded-full bg-surface-container/85 backdrop-blur-md text-on-surface border border-outline-variant hover:border-primary transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
            >
              {musicEnabled ? (
                <Music
                  size={20}
                  className="text-on-primary-container shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <VolumeX
                  size={20}
                  className="text-on-surface-variant shrink-0"
                  aria-hidden="true"
                />
              )}
              <span className="hidden md:inline font-label text-label-sm text-on-surface whitespace-nowrap">
                {musicEnabled ? "Music: On" : "Music: Muted"}
              </span>
            </button>
          }
        />
      }
      footer={
        <footer className="hidden md:flex w-full max-w-7xl mx-auto px-gutter-xl pb-gutter-lg items-center justify-between text-on-surface-variant">
          <span className="font-mono text-mono-sm tabular-nums">
            OAKRIDGE HIGH • LOCKDOWN ACTIVE
          </span>
          <span className="font-body text-body-sm">
            4 Connected Rooms • Ages 14+
          </span>
        </footer>
      }
    >
      <FadeIn
        yOffset={12}
        className="max-w-3xl w-full mx-auto flex flex-col items-center gap-gutter-md md:gap-gutter-lg"
      >
        {/* Subtitle Pill & Display Title */}
        <div className="flex flex-col items-center gap-gutter-sm">
          <span className="inline-flex items-center gap-gutter-xs px-gutter-sm md:px-gutter-md py-gutter-xs rounded-full bg-surface-container/85 backdrop-blur-md border border-primary/40 font-label text-label-sm text-on-primary-container uppercase tracking-widest">
            <MoonStar
              size={16}
              className="text-gold shrink-0 w-3.5 h-3.5 md:w-4 md:h-4"
              aria-hidden="true"
            />
            <span>THE MIDNIGHT ESCAPE</span>
          </span>

          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface tracking-wide md:tracking-wider drop-shadow-[0_4px_24px_rgba(9,8,20,0.95)]">
            DETENTION
          </h1>

          <p className="font-body text-body-md md:text-body-lg text-on-surface-variant max-w-xl text-pretty">
            Four rooms. One escape. No turning back.
          </p>
        </div>

        {/* Primary & Saved Progress Actions */}
        <div className="flex flex-col items-center gap-gutter-sm md:gap-gutter-md w-full md:max-w-md pt-gutter-sm">
          <div className="flex flex-col md:flex-row md:flex-wrap items-stretch md:items-center justify-center gap-gutter-sm md:gap-gutter-md w-full">
            <Button
              variant="primary"
              size="lg"
              className="w-full md:flex-1 md:min-w-[200px]"
              leftIcon={
                <Play size={20} className="fill-current" aria-hidden="true" />
              }
              onClick={handleStartGame}
            >
              Start Game
            </Button>

            <Button
              variant="secondary"
              size="lg"
              disabled={!hasSavedSession}
              title={
                hasSavedSession
                  ? "Resume your saved session"
                  : "No saved session in this browser yet"
              }
              className="w-full md:flex-1 md:min-w-[200px]"
              leftIcon={
                <History size={20} className="text-gold" aria-hidden="true" />
              }
              onClick={handleContinueGame}
            >
              Continue Game
            </Button>
          </div>

          {/* Secondary Utility Navigation */}
          <nav
            aria-label="Game information"
            className="grid grid-cols-2 md:flex md:flex-wrap items-center justify-center gap-gutter-sm md:gap-gutter-md w-full md:w-auto pt-gutter-xs"
          >
            <Button
              variant="utility"
              className="min-h-[44px] px-gutter-sm md:px-gutter-lg py-gutter-sm text-label-sm md:text-label-lg"
              leftIcon={
                <Trophy
                  size={16}
                  className="text-gold md:w-[18px] md:h-[18px]"
                  aria-hidden="true"
                />
              }
              onClick={() => {
                audioService.playSfx("click");
                router.push("/leaderboard");
              }}
            >
              Leaderboard
            </Button>

            <Button
              variant="utility"
              className="min-h-[44px] px-gutter-sm md:px-gutter-lg py-gutter-sm text-label-sm md:text-label-lg"
              leftIcon={
                <HelpCircle
                  size={16}
                  className="text-on-primary-container md:w-[18px] md:h-[18px]"
                  aria-hidden="true"
                />
              }
              onClick={() => {
                audioService.playSfx("click");
                router.push("/instructions");
              }}
            >
              How to Play
            </Button>
          </nav>

          {/* LocalStorage Saved-Session Indicator */}
          {hasSavedSession ? (
            <p
              aria-live="polite"
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-surface-container-low/80 backdrop-blur-md border border-gold/30 font-mono text-mono-sm text-on-surface-variant tabular-nums"
            >
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-gold shrink-0"
              />
              <span>
                {gameStatus === "completed" ? "Completed" : "Saved"}:{" "}
                {playerName.trim() || "Student"} •{" "}
                {gameStatus === "completed"
                  ? "Escaped"
                  : mainGateUnlocked
                    ? "Main Gate Ready"
                    : `Room ${currentLevel}/4`}{" "}
                • {formatScoreDisplay(totalScore)}
              </span>
            </p>
          ) : (
            <p className="font-body text-body-sm text-on-surface-variant/80">
              No saved game on this browser yet. Click Start Game to begin.
            </p>
          )}
        </div>
      </FadeIn>

      <ConfirmationModal
        open={confirmNewGameOpen}
        title="Start a New Adventure?"
        description={`An unfinished session for "${playerName.trim() || "Student"}" is saved in this browser.`}
        details="Starting a new game will reset your current room progress, inventory, and score."
        confirmLabel="Start New Game"
        cancelLabel="Keep Saved Progress"
        variant="danger"
        onCancel={() => setConfirmNewGameOpen(false)}
        onConfirm={() => {
          setConfirmNewGameOpen(false);
          resetProgress();
          router.push("/register");
        }}
      />
    </StageContainer>
  );
}
