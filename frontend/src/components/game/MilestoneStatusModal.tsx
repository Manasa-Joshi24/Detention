"use client";

import { Clock, Compass, HelpCircle, Lock, Sparkles } from "lucide-react";
import { Badge, Button, Modal } from "@/components/ui";
import { LEVEL_METADATA_BY_ID, MILESTONE_DESTINATIONS } from "@/data";
import type { LevelId, ScreenDestination } from "@/types";
import { formatScoreDisplay } from "@/utils";

export interface SavedSessionSummary {
  hasSavedSession: boolean;
  playerName: string;
  currentLevel: LevelId;
  completedCount: number;
  totalScore: number;
}

export interface MilestoneStatusModalProps {
  destination: ScreenDestination | null;
  onClose: () => void;
  savedSession: SavedSessionSummary;
}

export function MilestoneStatusModal({
  destination,
  onClose,
  savedSession,
}: MilestoneStatusModalProps) {
  const status = destination ? MILESTONE_DESTINATIONS[destination] : null;
  const isHowToPlay = destination === "how-to-play";
  const isContinue = destination === "continue";
  const currentRoom = LEVEL_METADATA_BY_ID[savedSession.currentLevel];

  return (
    <Modal
      open={Boolean(status)}
      onClose={onClose}
      title={status?.title ?? ""}
      closeLabel={isHowToPlay ? "Close instructions" : "Close milestone notice"}
      footer={
        <Button variant="primary" size="md" onClick={onClose}>
          Got It
        </Button>
      }
    >
      {status && (
        <div className="flex flex-col gap-gutter-md">
          {isHowToPlay ? (
            <>
              <p className="font-body text-body-md text-on-surface-variant">
                Explore four connected rooms—Classroom, Library, Forbidden
                Corridor, and Science Lab. Collect clues, solve puzzles to earn
                up to 100 points per room, and unlock the main school gate
                before midnight claims the halls.
              </p>
              <div className="flex items-start gap-gutter-sm rounded-md bg-surface-container-low/90 border border-outline-variant p-gutter-md">
                <HelpCircle
                  size={18}
                  className="text-on-primary-container shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="flex flex-col gap-gutter-xs">
                  <Badge variant="primary" size="sm" className="w-fit">
                    Quick Escape Guide
                  </Badge>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Clear each room sequentially to earn keys, unlock the next
                    wing, and open Eastervale Academy&apos;s main exit gate.
                  </p>
                </div>
              </div>
            </>
          ) : (
            <>
              {!status.ready && (
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <Badge
                    variant="gold"
                    size="sm"
                    icon={<Clock size={14} aria-hidden="true" />}
                  >
                    Available in {status.availableInMilestone}
                  </Badge>
                  <Badge
                    variant="neutral"
                    size="sm"
                    icon={<Lock size={14} aria-hidden="true" />}
                  >
                    Preview Locked
                  </Badge>
                </div>
              )}

              <p className="font-body text-body-md text-on-surface-variant">
                {status.message}
              </p>

              {isContinue && (
                <div className="rounded-md bg-surface-container-low/90 border border-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
                  <div className="flex items-center gap-gutter-xs font-label text-label-sm text-on-surface">
                    {savedSession.hasSavedSession ? (
                      <>
                        <Sparkles
                          size={15}
                          className="text-gold shrink-0"
                          aria-hidden="true"
                        />
                        <span>Saved Session Detected in LocalStorage</span>
                      </>
                    ) : (
                      <>
                        <Compass
                          size={15}
                          className="text-on-surface-variant shrink-0"
                          aria-hidden="true"
                        />
                        <span>No Saved Session Yet</span>
                      </>
                    )}
                  </div>
                  {savedSession.hasSavedSession ? (
                    <p className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                      {savedSession.playerName.trim() || "Student"} •{" "}
                      {currentRoom.shortName} (Room {savedSession.currentLevel}
                      /4) • {savedSession.completedCount}/4 cleared •{" "}
                      {formatScoreDisplay(savedSession.totalScore)}
                    </p>
                  ) : (
                    <p className="font-body text-body-sm text-on-surface-variant">
                      No active progress is stored locally yet. Click Start Game
                      to register your Eastervale Academy student pass and begin
                      tonight&apos;s escape.
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </Modal>
  );
}
