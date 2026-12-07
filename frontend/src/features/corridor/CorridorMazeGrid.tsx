"use client";

import { motion, useReducedMotion } from "motion/react";
import {
  AlertTriangle,
  BrickWall,
  Columns2,
  DoorOpen,
  Eye,
  Footprints,
  KeyRound,
  Lock,
  Moon,
} from "lucide-react";
import { CORRIDOR_MAZE_CONFIG } from "@/data";
import { manhattanDistance } from "@/engine";
import { useGameStore } from "@/stores";
import { CorridorTileType } from "@/types";

export interface CorridorMazeGridProps {
  playerRow: number;
  playerCol: number;
  hasKey: boolean;
  monsterAwakened: boolean;
  changingWallClosed: boolean;
}

export function CorridorMazeGrid({
  playerRow,
  playerCol,
  hasKey,
  monsterAwakened,
  changingWallClosed,
}: CorridorMazeGridProps) {
  const prefersReduced = useReducedMotion();
  const userReducedMotion = useGameStore(
    (state) => state.soundPreferences.reducedMotion,
  );
  const disableMotion = Boolean(prefersReduced || userReducedMotion);

  const { grid, changingWallCoord } = CORRIDOR_MAZE_CONFIG;

  return (
    <div
      role="grid"
      aria-label="7 by 7 Forbidden Corridor Maze"
      data-testid="corridor-maze-grid"
      className="grid grid-cols-7 gap-1 sm:gap-1.5 w-full max-w-[500px] aspect-square p-gutter-xs sm:p-gutter-sm rounded-lg bg-surface-container-low border border-outline-variant shadow-inner"
    >
      {grid.map((rowTiles, r) =>
        rowTiles.map((tile, c) => {
          const isPlayer = playerRow === r && playerCol === c;
          const isChangingWall =
            changingWallCoord !== null &&
            changingWallCoord.row === r &&
            changingWallCoord.col === c;
          const isMonsterAdjacent =
            tile === CorridorTileType.EMPTY &&
            !isChangingWall &&
            manhattanDistance({ row: r, col: c }, { row: 4, col: 6 }) === 1;

          let cellClasses =
            "relative rounded-md flex items-center justify-center aspect-square border select-none transition-colors ";
          let ariaLabel = `Row ${r + 1} Column ${c + 1}: `;

          if (isPlayer) {
            cellClasses +=
              "bg-primary text-on-primary border-2 border-gold shadow-[0_0_16px_rgba(168,85,247,0.7)] z-10";
            ariaLabel += "Your current position";
          } else if (tile === CorridorTileType.WALL) {
            cellClasses +=
              "bg-surface border-outline/80 text-on-surface-variant/45";
            ariaLabel += "Locked locker wall";
          } else if (isChangingWall && changingWallClosed) {
            cellClasses +=
              "bg-warning-container/75 border-2 border-dashed border-warning text-on-warning-container";
            ariaLabel += "Shifting gate (Closed)";
          } else if (isChangingWall) {
            cellClasses +=
              "bg-surface-container border-2 border-dashed border-primary/50 text-on-primary-container/80";
            ariaLabel += "Shifting gate (Open)";
          } else if (tile === CorridorTileType.TRAP) {
            cellClasses +=
              "bg-danger-container/85 border-danger/70 text-on-danger-container";
            ariaLabel += "Loose floorboard trap (-3 extra energy, +3 noise)";
          } else if (tile === CorridorTileType.KEY && !hasKey) {
            cellClasses +=
              "bg-gold-container/85 border-2 border-gold text-gold shadow-[0_0_16px_rgba(251,191,36,0.45)]";
            ariaLabel += "Laboratory Security Key";
          } else if (tile === CorridorTileType.MONSTER) {
            cellClasses += monsterAwakened
              ? "bg-danger border-2 border-gold text-on-danger shadow-[0_0_20px_rgba(239,68,68,0.65)]"
              : "bg-secondary-container border-secondary text-on-secondary-container";
            ariaLabel += monsterAwakened
              ? "Awakened Hall Guardian"
              : "Sleeping Hall Guardian (Dangerous)";
          } else if (tile === CorridorTileType.EXIT) {
            cellClasses += hasKey
              ? "bg-success-container border-2 border-success text-on-success-container shadow-[0_0_18px_rgba(34,197,94,0.45)]"
              : "bg-surface-container-high border-gold/55 text-gold";
            ariaLabel += hasKey
              ? "Unlocked Science Lab Exit Door"
              : "Locked Science Lab Exit Door (Requires Security Key)";
          } else if (isMonsterAdjacent) {
            cellClasses +=
              "bg-surface-container border-secondary/45 text-on-secondary-container/70";
            ariaLabel += "Floor tile next to sleeping guardian (+2 noise)";
          } else {
            cellClasses += "bg-surface-container border-outline-variant/85";
            ariaLabel +=
              tile === CorridorTileType.START ? "Corridor entrance" : "Safe floor";
          }

          return (
            <div
              key={`${r}-${c}`}
              role="gridcell"
              aria-label={ariaLabel}
              data-testid={`maze-cell-${r}-${c}`}
              className={cellClasses}
            >
              {isPlayer ? (
                <motion.div
                  key={`player-${r}-${c}`}
                  initial={disableMotion ? false : { scale: 0.8 }}
                  animate={disableMotion ? undefined : { scale: 1 }}
                  transition={{ duration: 0.14 }}
                  className="flex flex-col items-center justify-center"
                >
                  <Footprints
                    className="w-4 h-4 sm:w-5 sm:h-5"
                    aria-hidden="true"
                  />
                </motion.div>
              ) : tile === CorridorTileType.WALL ? (
                <BrickWall
                  className="w-4 h-4 sm:w-5 sm:h-5"
                  aria-hidden="true"
                />
              ) : isChangingWall && changingWallClosed ? (
                <Lock className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
              ) : isChangingWall ? (
                <Columns2
                  className="w-4 h-4 sm:w-5 sm:h-5"
                  aria-hidden="true"
                />
              ) : tile === CorridorTileType.TRAP ? (
                <AlertTriangle
                  className="w-4 h-4 sm:w-5 sm:h-5"
                  aria-hidden="true"
                />
              ) : tile === CorridorTileType.KEY && !hasKey ? (
                <motion.div
                  animate={
                    disableMotion ? undefined : { scale: [1, 1.1, 1] }
                  }
                  transition={
                    disableMotion
                      ? undefined
                      : { duration: 2, repeat: Infinity, ease: "easeInOut" }
                  }
                >
                  <KeyRound
                    className="w-4 h-4 sm:w-5 sm:h-5"
                    aria-hidden="true"
                  />
                </motion.div>
              ) : tile === CorridorTileType.MONSTER ? (
                <motion.div
                  animate={
                    disableMotion
                      ? undefined
                      : monsterAwakened
                        ? { scale: [1, 1.15, 1] }
                        : { scale: [1, 1.06, 1] }
                  }
                  transition={
                    disableMotion
                      ? undefined
                      : {
                          duration: monsterAwakened ? 0.6 : 2.6,
                          repeat: Infinity,
                          ease: "easeInOut",
                        }
                  }
                >
                  {monsterAwakened ? (
                    <Eye
                      className="w-4 h-4 sm:w-5 sm:h-5"
                      aria-hidden="true"
                    />
                  ) : (
                    <Moon
                      className="w-4 h-4 sm:w-5 sm:h-5"
                      aria-hidden="true"
                    />
                  )}
                </motion.div>
              ) : tile === CorridorTileType.EXIT ? (
                hasKey ? (
                  <DoorOpen
                    className="w-4 h-4 sm:w-5 sm:h-5"
                    aria-hidden="true"
                  />
                ) : (
                  <Lock className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
                )
              ) : isMonsterAdjacent ? (
                <span
                  aria-hidden="true"
                  className="font-mono text-[10px] opacity-70"
                >
                  !
                </span>
              ) : null}
            </div>
          );
        }),
      )}
    </div>
  );
}
