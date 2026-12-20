"use client";

import type { ReactNode } from "react";
import { Pause, Settings, Star, Volume2, VolumeX } from "lucide-react";
import { ProgressIndicator } from "@/components/ui/ProgressIndicator";

export interface HudHeaderMinimalProps {
  variant: "minimal";
  leftSlot?: ReactNode;
  rightSlot?: ReactNode;
  className?: string;
}

export interface HudHeaderGameProps {
  variant?: "game";
  playerName?: string;
  avatarInitials?: string;
  avatarNode?: ReactNode;
  roomLabel?: string;
  subtitle?: string;
  progressPercent?: number;
  scoreText?: string;
  muted?: boolean;
  onToggleMute?: () => void;
  onOpenSettings?: () => void;
  onPause?: () => void;
  extraSlot?: ReactNode;
  className?: string;
}

export type HudHeaderProps = HudHeaderMinimalProps | HudHeaderGameProps;

export function HudHeader(props: HudHeaderProps) {
  if (props.variant === "minimal") {
    return (
      <header
        className={`w-full max-w-7xl mx-auto px-gutter-md sm:px-gutter-xl pt-gutter-md sm:pt-gutter-lg flex items-center justify-between gap-gutter-sm ${props.className ?? ""}`.trim()}
      >
        <div className="flex items-center gap-gutter-sm">{props.leftSlot}</div>
        <div className="flex items-center gap-gutter-sm">{props.rightSlot}</div>
      </header>
    );
  }

  const {
    playerName = "Student",
    avatarInitials,
    avatarNode,
    roomLabel = "Room 1 of 4",
    subtitle = "Eastervale Academy • Midnight Map",
    progressPercent = 0,
    scoreText = "000 / 400",
    muted = false,
    onToggleMute,
    onOpenSettings,
    onPause,
    extraSlot,
    className = "",
  } = props;

  const initials =
    avatarInitials ??
    playerName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("");

  return (
    <header
      className={`w-full border-b border-outline-variant bg-surface-container-low/95 backdrop-blur-md z-30 ${className}`.trim()}
    >
      {/* Desktop HUD */}
      <div className="hidden md:flex max-w-7xl mx-auto px-gutter-xl py-gutter-md items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md min-w-0">
          {avatarNode ? (
            <div className="w-11 h-11 rounded-full overflow-hidden border-2 border-primary shrink-0">
              {avatarNode}
            </div>
          ) : (
            <div
              aria-hidden="true"
              className="w-11 h-11 rounded-full bg-primary-container border-2 border-primary flex items-center justify-center font-headline text-title-md text-on-primary-container shrink-0"
            >
              {initials || "ST"}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-gutter-sm">
              <span className="font-headline text-title-md text-on-surface truncate">
                {playerName}
              </span>
              <span className="px-gutter-sm py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm whitespace-nowrap">
                {roomLabel}
              </span>
            </div>
            <p className="font-body text-body-sm text-on-surface-variant truncate">
              {subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-gutter-xl">
          {extraSlot}
          <div className="min-w-[180px] lg:min-w-[200px]">
            <ProgressIndicator
              variant="bar"
              value={progressPercent}
              max={100}
              label="ESCAPE PROGRESS"
              showPercentage
            />
          </div>

          <div className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-surface-container border border-gold/40">
            <Star size={18} className="text-gold shrink-0" aria-hidden="true" />
            <span className="font-mono text-mono-md text-gold tabular-nums whitespace-nowrap">
              {scoreText}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-gutter-sm shrink-0">
          {onToggleMute && (
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? "Unmute sound" : "Mute sound"}
              aria-pressed={muted}
              className="w-11 h-11 rounded-md bg-surface-container border border-outline-variant hover:border-primary flex items-center justify-center text-on-surface transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
            >
              {muted ? (
                <VolumeX size={20} aria-hidden="true" />
              ) : (
                <Volume2 size={20} aria-hidden="true" />
              )}
            </button>
          )}
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Game settings"
              className="w-11 h-11 rounded-md bg-surface-container border border-outline-variant hover:border-primary flex items-center justify-center text-on-surface transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
            >
              <Settings size={20} aria-hidden="true" />
            </button>
          )}
          {onPause && (
            <button
              type="button"
              onClick={onPause}
              aria-label="Pause game"
              className="w-11 h-11 rounded-md bg-surface-container border border-outline-variant hover:border-primary flex items-center justify-center text-on-surface transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
            >
              <Pause size={20} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Mobile HUD */}
      <div className="flex md:hidden flex-col gap-gutter-sm px-gutter-md py-gutter-sm">
        <div className="flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm min-w-0">
            {avatarNode ? (
              <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-primary shrink-0">
                {avatarNode}
              </div>
            ) : (
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-primary-container border-2 border-primary flex items-center justify-center font-headline text-label-lg text-on-primary-container shrink-0"
              >
                {initials || "ST"}
              </div>
            )}
            <div className="min-w-0">
              <span className="font-headline text-title-md text-on-surface block truncate">
                {playerName}
              </span>
              <span className="font-mono text-mono-sm text-gold tabular-nums block">
                {scoreText} PTS
              </span>
            </div>
          </div>

          <div className="flex items-center gap-gutter-xs shrink-0">
            {onToggleMute && (
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? "Unmute sound" : "Mute sound"}
                aria-pressed={muted}
                className="w-11 h-11 rounded-md bg-surface-container border border-outline-variant flex items-center justify-center text-on-surface cursor-pointer"
              >
                {muted ? (
                  <VolumeX size={20} aria-hidden="true" />
                ) : (
                  <Volume2 size={20} aria-hidden="true" />
                )}
              </button>
            )}
            {onPause && (
              <button
                type="button"
                onClick={onPause}
                aria-label="Pause game"
                className="w-11 h-11 rounded-md bg-surface-container border border-outline-variant flex items-center justify-center text-on-surface cursor-pointer"
              >
                <Pause size={20} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <ProgressIndicator
          variant="bar"
          value={progressPercent}
          max={100}
          showPercentage
        />
      </div>
    </header>
  );
}
