"use client";

import { motion, useReducedMotion } from "motion/react";
import { Ban, Flame, Radio } from "lucide-react";
import { LAB_PUZZLE_CONFIG } from "@/data";
import { coordKey } from "@/engine";
import { useGameStore } from "@/stores";
import {
  LabTileType,
  type LaserSimulationResult,
  MirrorOrientation,
  type MirrorOrientationsMap,
} from "@/types";

export interface LabLaserGridProps {
  mirrorOrientations: MirrorOrientationsMap;
  simulation: LaserSimulationResult;
  disabled: boolean;
  onRotateMirror: (row: number, col: number) => void;
  onNonMirrorClick: () => void;
}

export function LabLaserGrid({
  mirrorOrientations,
  simulation,
  disabled,
  onRotateMirror,
  onNonMirrorClick,
}: LabLaserGridProps) {
  const prefersReduced = useReducedMotion();
  const userReducedMotion = useGameStore(
    (state) => state.soundPreferences.reducedMotion,
  );
  const disableMotion = Boolean(prefersReduced || userReducedMotion);

  const svgPoints = [
    ...simulation.path.map((pt) => `${pt.col * 100 + 50},${pt.row * 100 + 50}`),
    ...(simulation.boundaryExitPoint
      ? [`${simulation.boundaryExitPoint.x},${simulation.boundaryExitPoint.y}`]
      : []),
  ].join(" ");

  const lastPoint = simulation.path[simulation.path.length - 1];

  return (
    <div className="relative w-full max-w-[480px] aspect-square p-gutter-xs sm:p-gutter-sm rounded-lg bg-surface-container-low border border-outline-variant shadow-inner">
      {/* 5x5 Interactive Grid */}
      <div
        role="grid"
        aria-label="5 by 5 Laser Security Grid"
        data-testid="lab-laser-grid"
        className="grid grid-cols-5 grid-rows-5 gap-1.5 sm:gap-2 w-full h-full relative z-10"
      >
        {LAB_PUZZLE_CONFIG.grid.map((rowTiles, r) =>
          rowTiles.map((tile, c) => {
            const key = coordKey(r, c);
            const mirrorDef = LAB_PUZZLE_CONFIG.mirrors.find(
              (m) => m.row === r && m.col === c,
            );
            const mirrorOri = mirrorOrientations[key];

            if (tile === LabTileType.EMITTER) {
              return (
                <button
                  key={key}
                  type="button"
                  onClick={onNonMirrorClick}
                  data-testid={`lab-cell-${r}-${c}`}
                  aria-label="Laser Emitter firing East"
                  className="rounded-md border-2 border-danger bg-danger-container/90 text-on-danger-container flex flex-col items-center justify-center gap-0.5 cursor-default"
                >
                  <Flame className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
                  <span className="font-mono text-[10px] leading-none">E →</span>
                </button>
              );
            }

            if (tile === LabTileType.TARGET) {
              const active = simulation.targetReached;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={onNonMirrorClick}
                  data-testid={`lab-cell-${r}-${c}`}
                  aria-label={
                    active
                      ? "Target Sensor Activated"
                      : "Target Sensor Inactive"
                  }
                  className={`rounded-md border-2 flex flex-col items-center justify-center gap-0.5 cursor-default transition-all ${
                    active
                      ? "bg-success-container border-success text-on-success-container shadow-[0_0_24px_rgba(34,197,94,0.65)]"
                      : "bg-gold-container/75 border-gold text-gold"
                  }`}
                >
                  <Radio className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
                  <span className="font-mono text-[10px] leading-none font-bold">
                    {active ? "ON" : "TGT"}
                  </span>
                </button>
              );
            }

            if (tile === LabTileType.OBSTACLE) {
              return (
                <button
                  key={key}
                  type="button"
                  onClick={onNonMirrorClick}
                  data-testid={`lab-cell-${r}-${c}`}
                  aria-label={`Obstacle at row ${r + 1} column ${c + 1}`}
                  className="rounded-md border border-outline bg-surface text-on-surface-variant/75 flex items-center justify-center cursor-not-allowed"
                >
                  <Ban className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
                </button>
              );
            }

            if (tile === LabTileType.MIRROR && mirrorDef && mirrorOri) {
              const isForward = mirrorOri === MirrorOrientation.FORWARD_SLASH;
              const angle = isForward ? -45 : 45;
              const symbolText = isForward ? "/" : "\\";

              return (
                <button
                  key={key}
                  type="button"
                  disabled={disabled}
                  onClick={() => onRotateMirror(r, c)}
                  data-testid={`lab-mirror-${mirrorDef.id}`}
                  aria-label={`Rotate ${mirrorDef.label}, currently ${isForward ? "Forward Slash" : "Back Slash"}`}
                  className={`relative rounded-md border-2 flex items-center justify-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold ${
                    disabled
                      ? "bg-primary-container/35 border-primary/40 opacity-75 cursor-not-allowed"
                      : "bg-primary-container/65 border-primary hover:border-gold hover:bg-primary-container/85 shadow-[0_0_16px_rgba(168,85,247,0.3)] cursor-pointer"
                  }`}
                >
                  <motion.span
                    animate={disableMotion ? undefined : { rotate: angle }}
                    style={disableMotion ? { transform: `rotate(${angle}deg)` } : undefined}
                    transition={{ duration: 0.16, ease: "easeOut" }}
                    className="w-9 sm:w-11 h-1.5 rounded-full bg-on-primary-container block shadow-[0_0_10px_rgba(240,219,255,0.85)]"
                  />
                  <span className="absolute top-1 left-1.5 font-mono text-[10px] text-gold leading-none">
                    {mirrorDef.id}
                  </span>
                  <span className="absolute bottom-1 right-1.5 font-mono text-[10px] text-on-surface-variant leading-none">
                    {symbolText}
                  </span>
                </button>
              );
            }

            return (
              <button
                key={key}
                type="button"
                onClick={onNonMirrorClick}
                data-testid={`lab-cell-${r}-${c}`}
                aria-label={`Empty floor at row ${r + 1} column ${c + 1}`}
                className="rounded-md border border-outline-variant/85 bg-surface-container/80 cursor-default"
              />
            );
          }),
        )}
      </div>

      {/* SVG Laser Beam Overlay (derived from pure simulation coordinates) */}
      <svg
        viewBox="0 0 500 500"
        data-testid="lab-laser-svg"
        className="absolute inset-0 w-full h-full pointer-events-none p-gutter-xs sm:p-gutter-sm z-20"
        aria-hidden="true"
      >
        <polyline
          data-testid="laser-glow-polyline"
          points={svgPoints}
          fill="none"
          stroke={simulation.targetReached ? "#22C55E" : "#EF4444"}
          strokeWidth="12"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.35"
        />
        <polyline
          data-testid="laser-beam-polyline"
          points={svgPoints}
          fill="none"
          stroke={simulation.targetReached ? "#86EFAC" : "#F87171"}
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Collision / Loop Termination Spark */}
        {simulation.obstacleHit && lastPoint && (
          <circle
            cx={lastPoint.col * 100 + 50}
            cy={lastPoint.row * 100 + 50}
            r="10"
            fill="#F59E0B"
            fillOpacity="0.8"
          />
        )}
      </svg>
    </div>
  );
}
