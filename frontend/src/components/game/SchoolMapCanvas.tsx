"use client";

import {
  BookOpen,
  CheckCircle2,
  DoorClosed,
  DoorOpen,
  FlaskConical,
  Footprints,
  Library,
  Lock,
} from "lucide-react";
import type { LevelId, LevelMetadata, RoomVisualState } from "@/types";
import { Button } from "@/components/ui";
import { LevelStatusBadge } from "./LevelStatusBadge";
import { SCHOOL_FLOORPLAN_BACKDROP_URI } from "./SceneBackdrops";

export interface SchoolMapCanvasProps {
  levels: readonly LevelMetadata[];
  levelStates: Record<LevelId, RoomVisualState>;
  currentLevel: LevelId;
  completedCount: number;
  onEnterLevel: (level: LevelMetadata) => void;
  onSelectLockedLevel: (level: LevelMetadata) => void;
  onSelectExitGate: () => void;
}

const ROOM_ICONS: Record<LevelId, typeof BookOpen> = {
  1: BookOpen,
  2: Library,
  3: Footprints,
  4: FlaskConical,
};

const DESKTOP_NODE_OFFSET: Record<LevelId, string> = {
  1: "self-end mb-gutter-xl",
  2: "self-start mt-gutter-lg",
  3: "self-end mb-gutter-lg",
  4: "self-start mt-gutter-md",
};

export function SchoolMapCanvas({
  levels,
  levelStates,
  currentLevel,
  completedCount,
  onEnterLevel,
  onSelectLockedLevel,
  onSelectExitGate,
}: SchoolMapCanvasProps) {
  const gateUnlocked = completedCount >= levels.length;

  const getNodeStyles = (state: RoomVisualState) => {
    switch (state) {
      case "completed":
        return {
          card: "bg-surface-container/95 border-2 border-success/60 shadow-[0_0_24px_rgba(34,197,94,0.2)] hover:bg-surface-container-high",
          circle: "bg-success text-on-success",
          title: "text-on-surface",
        };
      case "active":
        return {
          card: "bg-surface-container/95 border-2 border-primary shadow-[0_0_28px_rgba(168,85,247,0.5)] hover:bg-surface-container-high",
          circle: "bg-primary text-on-primary",
          title: "text-on-surface",
        };
      case "unlocked":
        return {
          card: "bg-surface-container/95 border border-secondary/60 hover:border-primary hover:bg-surface-container-high",
          circle: "bg-secondary text-on-secondary",
          title: "text-on-surface",
        };
      case "locked":
        return {
          card: "bg-surface-container/85 border border-outline-variant opacity-80 hover:border-outline",
          circle:
            "bg-surface-container-high text-on-surface-variant border border-outline",
          title: "text-on-surface-variant",
        };
    }
  };

  return (
    <section
      aria-label="Haunted School Map"
      className="relative rounded-xl overflow-hidden border border-outline-variant bg-surface-container-low min-h-[460px] lg:min-h-[540px] flex flex-col justify-between"
    >
      {/* Blueprint Floorplan Backdrop */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-cover bg-center opacity-50 pointer-events-none"
        style={{ backgroundImage: `url("${SCHOOL_FLOORPLAN_BACKDROP_URI}")` }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-br from-surface/70 via-surface-container-low/60 to-surface/85 pointer-events-none"
      />

      {/* Desktop Glowing Pathway SVG */}
      <svg
        viewBox="0 0 800 500"
        className="hidden md:block absolute inset-0 w-full h-full pointer-events-none"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M 110 340 C 190 340, 210 170, 285 170"
          fill="none"
          stroke={levelStates[2] === "locked" ? "#474554" : "#A855F7"}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="8 8"
          opacity={levelStates[2] === "locked" ? 0.6 : 0.9}
        />
        <path
          d="M 285 170 C 365 170, 385 315, 465 315"
          fill="none"
          stroke={levelStates[3] === "locked" ? "#474554" : "#A855F7"}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="8 8"
          opacity={levelStates[3] === "locked" ? 0.6 : 0.9}
        />
        <path
          d="M 465 315 C 540 315, 555 165, 625 165"
          fill="none"
          stroke={levelStates[4] === "locked" ? "#474554" : "#A855F7"}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="8 8"
          opacity={levelStates[4] === "locked" ? 0.6 : 0.9}
        />
        <path
          d="M 625 165 C 685 165, 700 325, 705 365"
          fill="none"
          stroke={gateUnlocked ? "#FBBF24" : "#474554"}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="6 6"
          opacity={gateUnlocked ? 0.95 : 0.6}
        />
      </svg>

      {/* Map Header & Legend */}
      <div className="relative z-10 p-gutter-md md:p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-sm md:gap-gutter-md">
        <div>
          <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface">
            <span className="md:hidden">School Map</span>
            <span className="hidden md:inline">Oakridge High</span>
          </h1>
          <p className="hidden md:block font-body text-body-sm text-on-surface-variant">
            Follow the glowing path to unlock the main gate.
          </p>
        </div>

        <span className="md:hidden px-gutter-sm py-gutter-xs rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
          Room {currentLevel} / 4
        </span>

        {/* 4-State Legend */}
        <div className="flex flex-wrap items-center gap-gutter-sm px-gutter-md py-gutter-xs rounded-full bg-surface/85 backdrop-blur-md border border-outline-variant">
          <span className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-success">
            <span className="w-2.5 h-2.5 rounded-full bg-success" /> Completed
          </span>
          <span className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-on-primary-container">
            <span className="w-2.5 h-2.5 rounded-full bg-primary" /> Active
          </span>
          <span className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-on-secondary-container">
            <span className="w-2.5 h-2.5 rounded-full bg-secondary" /> Unlocked
          </span>
          <span className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-on-surface-variant">
            <span className="w-2.5 h-2.5 rounded-full bg-outline" /> Locked
          </span>
        </div>
      </div>

      {/* Desktop 5-Node Pathway */}
      <div className="hidden md:grid relative z-10 flex-1 grid-cols-5 gap-gutter-sm items-center px-gutter-lg py-gutter-lg">
        {levels.map((level) => {
          const state = levelStates[level.id];
          const isLocked = state === "locked";
          const styles = getNodeStyles(state);
          const RoomIcon =
            state === "completed"
              ? CheckCircle2
              : isLocked
                ? Lock
                : ROOM_ICONS[level.id];

          return (
            <button
              key={level.id}
              type="button"
              onClick={() =>
                isLocked ? onSelectLockedLevel(level) : onEnterLevel(level)
              }
              aria-label={`${level.shortName} (${state})`}
              className={`${DESKTOP_NODE_OFFSET[level.id]} flex flex-col items-center gap-gutter-xs p-gutter-md rounded-lg backdrop-blur-md transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold cursor-pointer ${styles.card}`}
            >
              <div
                className={`w-12 h-12 rounded-full flex items-center justify-center ${styles.circle}`}
              >
                <RoomIcon size={22} aria-hidden="true" />
              </div>
              <span
                className={`font-headline text-title-md text-center ${styles.title}`}
              >
                {level.shortName}
              </span>
              <LevelStatusBadge state={state} />
            </button>
          );
        })}

        {/* Node 5: Main Exit Gate */}
        <button
          type="button"
          onClick={onSelectExitGate}
          aria-label={
            gateUnlocked
              ? "Main Exit Gate (Unlocked)"
              : "Main Exit Gate (Locked — Requires 4 Room Seals)"
          }
          className={`self-end mb-gutter-sm flex flex-col items-center gap-gutter-xs p-gutter-md rounded-lg bg-surface-container/90 backdrop-blur-md transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold cursor-pointer ${
            gateUnlocked
              ? "border-2 border-gold shadow-[0_0_28px_rgba(251,191,36,0.35)]"
              : "border border-gold/30 opacity-90 hover:border-gold/60"
          }`}
        >
          <div className="w-12 h-12 rounded-full bg-gold-container text-gold flex items-center justify-center border border-gold/40">
            <DoorClosed size={22} aria-hidden="true" />
          </div>
          <span className="font-headline text-title-md text-gold text-center">
            Exit Gate
          </span>
          <span className="px-gutter-sm py-0.5 rounded-full bg-surface-container-high text-on-surface-variant font-label text-label-sm">
            {gateUnlocked ? "Unlocked" : `${4 - completedCount} Seals Left`}
          </span>
        </button>
      </div>

      {/* Mobile Vertical Pathway */}
      <div className="md:hidden relative z-10 flex flex-col gap-gutter-md px-gutter-md pb-gutter-lg">
        <div className="flex flex-col gap-gutter-md pl-gutter-md border-l-2 border-primary/50 ml-gutter-xs">
          {levels.map((level) => {
            const state = levelStates[level.id];
            const isLocked = state === "locked";
            const RoomIcon =
              state === "completed"
                ? CheckCircle2
                : isLocked
                  ? Lock
                  : ROOM_ICONS[level.id];

            if (isLocked) {
              const prevLevel = levels.find((l) => l.id === level.id - 1);
              return (
                <button
                  key={level.id}
                  type="button"
                  onClick={() => onSelectLockedLevel(level)}
                  className="w-full text-left rounded-lg bg-surface-container/80 backdrop-blur-md border border-outline-variant p-gutter-md flex items-center justify-between gap-gutter-sm opacity-80 cursor-pointer"
                >
                  <div className="flex items-center gap-gutter-sm min-w-0">
                    <div className="w-10 h-10 rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center shrink-0">
                      <Lock size={18} aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-headline text-title-md text-on-surface-variant truncate">
                        {level.id}. {level.shortName}
                      </h2>
                      <span className="font-body text-body-sm text-on-surface-variant block truncate">
                        Locked • Clear {prevLevel?.shortName ?? "previous room"} first
                      </span>
                    </div>
                  </div>
                  <LevelStatusBadge state={state} />
                </button>
              );
            }

            return (
              <article
                key={level.id}
                className={`rounded-lg bg-surface-container/95 backdrop-blur-md p-gutter-md flex flex-col gap-gutter-sm ${
                  state === "active"
                    ? "border-2 border-primary shadow-[0_0_24px_rgba(168,85,247,0.3)]"
                    : state === "completed"
                      ? "border-2 border-success/60"
                      : "border border-secondary/60"
                }`}
              >
                <div className="flex items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-sm min-w-0">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                        state === "completed"
                          ? "bg-success text-on-success"
                          : "bg-primary text-on-primary"
                      }`}
                    >
                      <RoomIcon size={20} aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-headline text-title-md text-on-surface truncate">
                        {level.id}. {level.shortName}
                      </h2>
                      <LevelStatusBadge state={state} />
                    </div>
                  </div>
                  <span className="font-mono text-mono-sm text-gold tabular-nums shrink-0">
                    {level.maxScore} PTS
                  </span>
                </div>

                <p className="font-body text-body-sm text-on-surface-variant">
                  {level.description}
                </p>

                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  fullWidth
                  onClick={() => onEnterLevel(level)}
                  leftIcon={<DoorOpen size={18} aria-hidden="true" />}
                >
                  Enter Room
                </Button>
              </article>
            );
          })}

          {/* Mobile Main Exit Gate */}
          <button
            type="button"
            onClick={onSelectExitGate}
            className="w-full text-left rounded-lg bg-surface-container/85 backdrop-blur-md border border-gold/30 p-gutter-md flex items-center justify-between gap-gutter-sm cursor-pointer"
          >
            <div className="flex items-center gap-gutter-sm min-w-0">
              <div className="w-10 h-10 rounded-full bg-gold-container text-gold flex items-center justify-center shrink-0">
                <DoorClosed size={18} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="font-headline text-title-md text-gold truncate">
                  Main Exit Gate
                </h2>
                <span className="font-body text-body-sm text-on-surface-variant block truncate">
                  {gateUnlocked
                    ? "All 4 Room Seals broken"
                    : "Requires 4 Room Seals"}
                </span>
              </div>
            </div>
          </button>
        </div>
      </div>
    </section>
  );
}
