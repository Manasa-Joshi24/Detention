"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  CheckCircle2,
  Clock,
  Home,
  KeyRound,
  Map,
  Sparkles,
} from "lucide-react";
import { HudHeader } from "@/components/layout";
import { INVENTORY_ITEM_LABELS } from "@/data";
import { useHydrated } from "@/hooks";
import { audioService } from "@/services";
import { useGameStore } from "@/stores";
import type { LevelId } from "@/types";
import { formatScoreDisplay, getCompletionPercentage } from "@/utils";
import { AvatarPortrait } from "./AvatarPortrait";
import { MapHudHeader, type MapHudPresentation } from "./MapHudHeader";
import { SettingsOverlay } from "./SettingsOverlay";

export interface GameplayTelemetry {
  roomNumber: LevelId;
  roomName: string;
  roomScoreEstimate: number;
  roomMaxScore?: number;
  objectiveLabel: string;
  objectiveValue: string;
  elapsedTimeText: string;
  countdownLabel?: string;
  countdownValue?: string;
  countdownUrgent?: boolean;
  extraTelemetryChips?: ReactNode;
  isRoomCompleted?: boolean;
}

export interface GameHudProps {
  subtitle?: string;
  showReturnToMapInSettings?: boolean;
  showReturnToMapButton?: boolean;
  gameplayTelemetry?: GameplayTelemetry;
  cinematicMap?: MapHudPresentation;
  onPauseOverlayChange?: (open: boolean) => void;
}

export function GameHud({
  subtitle = "Eastervale Academy • Midnight Map",
  showReturnToMapInSettings = false,
  showReturnToMapButton = false,
  gameplayTelemetry,
  cinematicMap,
  onPauseOverlayChange,
}: GameHudProps) {
  const router = useRouter();
  const hydrated = useHydrated();

  const playerName = useGameStore((state) => state.playerName);
  const avatarId = useGameStore((state) => state.avatarId);
  const currentLevel = useGameStore((state) => state.currentLevel);
  const completedLevels = useGameStore((state) => state.completedLevels);
  const totalScore = useGameStore((state) => state.totalScore);
  const inventory = useGameStore((state) => state.inventory);
  const soundPreferences = useGameStore((state) => state.soundPreferences);
  const toggleMusic = useGameStore((state) => state.toggleMusic);
  const toggleSfx = useGameStore((state) => state.toggleSfx);
  const toggleReducedMotion = useGameStore(
    (state) => state.toggleReducedMotion,
  );
  const resetProgress = useGameStore((state) => state.resetProgress);

  const [settingsOpen, setSettingsOpen] = useState(false);

  const displayName = hydrated && playerName.trim() ? playerName : "Student";
  const displayAvatarId = hydrated ? avatarId : "maya";
  const displayRoomNumber = gameplayTelemetry?.roomNumber ?? currentLevel;
  const progressPercent = hydrated
    ? getCompletionPercentage(completedLevels)
    : 0;
  const scoreText = hydrated ? formatScoreDisplay(totalScore) : "000 / 400";
  const muted = hydrated ? !soundPreferences.musicEnabled : false;
  const displayInventory = hydrated ? inventory : [];

  const handleToggleSound = () => {
    audioService.playSfx("click");
    toggleMusic();
  };

  const openSettingsOverlay = () => {
    audioService.playSfx("click");
    setSettingsOpen(true);
    onPauseOverlayChange?.(true);
  };

  const closeSettingsOverlay = () => {
    setSettingsOpen(false);
    onPauseOverlayChange?.(false);
  };

  const quickNavButton = showReturnToMapButton ? (
    <button
      type="button"
      onClick={() => {
        audioService.playSfx("click");
        router.push("/map");
      }}
      aria-label="Return to Map"
      title="Return to School Map"
      className="inline-flex items-center gap-gutter-xs min-h-[44px] px-gutter-md rounded-md bg-surface-container border border-outline-variant hover:border-primary font-label text-label-sm text-on-surface transition-colors duration-state-change cursor-pointer"
    >
      <Map size={16} aria-hidden="true" />
      <span>Return to Map</span>
    </button>
  ) : (
    <button
      type="button"
      onClick={() => {
        audioService.playSfx("click");
        router.push("/");
      }}
      aria-label="Return to Home"
      title="Return to Home"
      className="inline-flex items-center gap-gutter-xs min-h-[44px] px-gutter-md rounded-md bg-surface-container border border-outline-variant hover:border-primary font-label text-label-sm text-on-surface transition-colors duration-state-change cursor-pointer"
    >
      <Home size={16} aria-hidden="true" />
      <span>Home</span>
    </button>
  );

  return (
    <>
      {cinematicMap ? (
        <MapHudHeader name={displayName} avatar={<AvatarPortrait avatarId={displayAvatarId} size="sm" />}
          room={displayRoomNumber} progress={progressPercent} score={totalScore} muted={muted}
          reduced={cinematicMap.reduced} onHome={cinematicMap.onHome} onMute={handleToggleSound}
          onSettings={openSettingsOverlay} />
      ) : <HudHeader
        variant="game"
        playerName={displayName}
        avatarNode={<AvatarPortrait avatarId={displayAvatarId} size="sm" />}
        roomLabel={`Room ${displayRoomNumber} of 4`}
        subtitle={subtitle}
        progressPercent={progressPercent}
        scoreText={scoreText}
        muted={muted}
        onToggleMute={handleToggleSound}
        onOpenSettings={openSettingsOverlay}
        onPause={openSettingsOverlay}
        extraSlot={quickNavButton}
      />}

      {gameplayTelemetry && (
        <section
          aria-label="Room status and inventory bar"
          className="w-full border-b border-outline-variant bg-surface-container-low/90 backdrop-blur-md z-20"
        >
          <div className="max-w-7xl mx-auto px-gutter-md md:px-gutter-xl py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
            {/* Room Telemetry Chips */}
            <div className="flex flex-wrap items-center gap-gutter-sm sm:gap-gutter-md">
              <div className="flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-md bg-surface-container border border-outline-variant">
                <Sparkles
                  size={15}
                  className="text-gold shrink-0"
                  aria-hidden="true"
                />
                <span className="font-label text-label-sm text-on-surface-variant">
                  Room Score:
                </span>
                <span
                  data-testid="room-score-estimate"
                  className="font-mono text-mono-sm text-gold tabular-nums"
                >
                  {gameplayTelemetry.roomScoreEstimate} /{" "}
                  {gameplayTelemetry.roomMaxScore ?? 100}
                </span>
              </div>

              <div className="flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-md bg-surface-container border border-outline-variant">
                <CheckCircle2
                  size={15}
                  className="text-primary shrink-0"
                  aria-hidden="true"
                />
                <span className="font-label text-label-sm text-on-surface-variant">
                  {gameplayTelemetry.objectiveLabel}:
                </span>
                <span
                  data-testid="riddle-progress-count"
                  className="font-mono text-mono-sm text-on-surface tabular-nums"
                >
                  {gameplayTelemetry.objectiveValue}
                </span>
              </div>

              <div className="flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-md bg-surface-container border border-outline-variant">
                <Clock
                  size={15}
                  className="text-on-primary-container shrink-0"
                  aria-hidden="true"
                />
                <span className="font-label text-label-sm text-on-surface-variant">
                  Time:
                </span>
                <span
                  data-testid="room-elapsed-timer"
                  className="font-mono text-mono-sm text-on-surface tabular-nums"
                >
                  {gameplayTelemetry.elapsedTimeText}
                </span>
              </div>

              {gameplayTelemetry.countdownValue && (
                <div
                  className={`flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-md border ${
                    gameplayTelemetry.countdownUrgent
                      ? "bg-danger-container/80 border-danger/60 text-on-danger-container"
                      : "bg-surface-container border-primary/40 text-on-surface"
                  }`}
                >
                  <Clock size={15} className="shrink-0" aria-hidden="true" />
                  <span className="font-label text-label-sm">
                    {gameplayTelemetry.countdownLabel ?? "Timer"}:
                  </span>
                  <span
                    data-testid="room-phase-countdown"
                    className="font-mono text-mono-sm tabular-nums font-bold"
                  >
                    {gameplayTelemetry.countdownValue}
                  </span>
                </div>
              )}

              {gameplayTelemetry.extraTelemetryChips}

              {gameplayTelemetry.isRoomCompleted && (
                <span className="px-gutter-sm py-1 rounded-full bg-success-container text-on-success-container border border-success/40 font-label text-label-sm">
                  Completed (Read-Only)
                </span>
              )}
            </div>

            {/* Persistent Inventory + Mobile Return to Map */}
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <div
                aria-label="Player inventory"
                data-testid="hud-inventory-bar"
                className="flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-md bg-surface-container border border-outline-variant"
              >
                <Briefcase
                  size={15}
                  className="text-on-surface-variant shrink-0"
                  aria-hidden="true"
                />
                <span className="font-label text-label-sm text-on-surface-variant">
                  Inventory:
                </span>
                {displayInventory.length === 0 ? (
                  <span className="font-mono text-mono-sm text-on-surface-variant">
                    Empty
                  </span>
                ) : (
                  <div className="flex flex-wrap items-center gap-gutter-xs">
                    {displayInventory.map((itemId) => (
                      <span
                        key={itemId}
                        className="inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-gold-container border border-gold/50 font-label text-label-sm text-gold"
                      >
                        <KeyRound size={13} aria-hidden="true" />
                        <span>{INVENTORY_ITEM_LABELS[itemId]}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {showReturnToMapButton && (
                <button
                  type="button"
                  onClick={() => {
                    audioService.playSfx("click");
                    router.push("/map");
                  }}
                  className="md:hidden inline-flex items-center gap-1 min-h-[44px] px-gutter-md rounded-md bg-surface-container border border-outline-variant hover:border-primary font-label text-label-sm text-on-surface cursor-pointer"
                >
                  <Map size={15} aria-hidden="true" />
                  <span>Return to Map</span>
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      <SettingsOverlay
        open={settingsOpen}
        audioVolumeControls={cinematicMap?.volumeControls}
        onClose={closeSettingsOverlay}
        musicEnabled={soundPreferences.musicEnabled}
        sfxEnabled={soundPreferences.sfxEnabled}
        reducedMotion={soundPreferences.reducedMotion}
        onToggleMusic={() => {
          audioService.playSfx("click");
          toggleMusic();
        }}
        onToggleSfx={() => {
          audioService.playSfx("click");
          toggleSfx();
        }}
        onToggleReducedMotion={() => {
          audioService.playSfx("click");
          toggleReducedMotion();
        }}
        onOpenHowToPlay={() => {
          closeSettingsOverlay();
          router.push("/instructions");
        }}
        onReturnToMap={
          showReturnToMapInSettings ? () => router.push("/map") : undefined
        }
        onReturnHome={() => router.push("/")}
        onRestartGame={() => {
          resetProgress();
          router.push("/");
        }}
      />
    </>
  );
}
