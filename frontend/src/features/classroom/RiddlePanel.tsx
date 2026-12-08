"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  CheckCircle2,
  DoorOpen,
  HelpCircle,
  KeyRound,
  Lightbulb,
  Lock,
  LockOpen,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { Badge, Button, Card } from "@/components/ui";
import {
  CLASSROOM_HINT_PENALTY,
  CLASSROOM_MAX_ANSWER_LENGTH,
  CLASSROOM_RIDDLES,
  CLASSROOM_RIDDLE_BY_ID,
} from "@/data";
import type {
  ClassroomFeedbackKind,
  ClassroomHintId,
  ClassroomHotspotId,
  ClassroomRiddleDefinition,
  ClassroomState,
} from "@/types";

export interface RiddlePanelProps {
  classroom: ClassroomState;
  activeHotspot: ClassroomHotspotId | null;
  feedbackMessage: string | null;
  feedbackKind: ClassroomFeedbackKind;
  onClosePanel: () => void;
  onSelectRiddle: (id: ClassroomHotspotId) => void;
  onSubmitAnswer: (id: ClassroomHotspotId, answer: string) => boolean;
  onRevealHint: (id: ClassroomHintId) => void;
  onOpenDrawer: () => void;
  onCollectKey: () => void;
  onUnlockDoor: () => void;
}

function getFeedbackClasses(kind: ClassroomFeedbackKind): string {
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

function isRiddleHotspot(
  hotspot: ClassroomHotspotId | null,
): hotspot is 'blackboard' | 'notebook' | 'textbook' {
  return (
    hotspot === "blackboard" ||
    hotspot === "notebook" ||
    hotspot === "textbook"
  );
}

interface RiddleAnswerFormProps {
  riddle: ClassroomRiddleDefinition;
  isHinted: boolean;
  onSubmitAnswer: (id: ClassroomHotspotId, answer: string) => boolean;
  onRevealHint: (id: ClassroomHintId) => void;
  onClosePanel: () => void;
}

function RiddleAnswerForm({
  riddle,
  isHinted,
  onSubmitAnswer,
  onRevealHint,
  onClosePanel,
}: RiddleAnswerFormProps) {
  const [answerInput, setAnswerInput] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 40);
    return () => window.clearTimeout(id);
  }, []);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const succeeded = onSubmitAnswer(riddle.id, answerInput);
    if (succeeded) {
      setAnswerInput("");
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-gutter-sm"
      noValidate
    >
      <label
        htmlFor="classroom-riddle-answer"
        className="font-label text-label-sm text-on-surface-variant"
      >
        Your Answer
      </label>
      <input
        ref={inputRef}
        id="classroom-riddle-answer"
        type="text"
        value={answerInput}
        onChange={(e) => setAnswerInput(e.target.value)}
        maxLength={CLASSROOM_MAX_ANSWER_LENGTH}
        autoComplete="off"
        placeholder="Type one word or short phrase..."
        className="w-full min-h-[46px] px-gutter-md rounded-md bg-surface-container-low border border-outline-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/40 font-body text-body-md text-on-surface placeholder:text-on-surface-variant/60"
      />

      <div className="flex flex-wrap items-center gap-gutter-sm pt-1">
        <Button
          type="submit"
          variant="primary"
          size="md"
          leftIcon={<Send size={16} aria-hidden="true" />}
          className="flex-1 min-w-[140px]"
        >
          Submit Answer
        </Button>
        <Button
          type="button"
          variant="utility"
          size="md"
          onClick={() => onRevealHint(riddle.hintId)}
          leftIcon={<HelpCircle size={16} aria-hidden="true" />}
        >
          {isHinted ? "Show Hint" : `Hint (-${CLASSROOM_HINT_PENALTY} pts)`}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="md"
          onClick={onClosePanel}
        >
          Close
        </Button>
      </div>
    </form>
  );
}

export function RiddlePanel({
  classroom,
  activeHotspot,
  feedbackMessage,
  feedbackKind,
  onClosePanel,
  onSelectRiddle,
  onSubmitAnswer,
  onRevealHint,
  onOpenDrawer,
  onCollectKey,
  onUnlockDoor,
}: RiddlePanelProps) {
  const selectedRiddle = isRiddleHotspot(activeHotspot)
    ? CLASSROOM_RIDDLE_BY_ID[activeHotspot]
    : null;

  return (
    <Card
      variant="default"
      padding="lg"
      className="h-full border-primary/35 justify-between"
    >
      <div className="flex flex-col gap-gutter-md">
        {/* Panel Header */}
        <div className="flex items-start justify-between gap-gutter-sm pb-gutter-sm border-b border-outline-variant">
          <div className="flex flex-col gap-1">
            <Badge
              variant="primary"
              size="sm"
              icon={<Sparkles size={13} aria-hidden="true" />}
              className="w-fit"
            >
              {selectedRiddle
                ? selectedRiddle.badgeLabel
                : activeHotspot === "drawer"
                  ? "Teacher's Desk"
                  : activeHotspot === "key"
                    ? "Key Item"
                    : activeHotspot === "door"
                      ? "Classroom Exit"
                      : "Room Investigation"}
            </Badge>
            <h2 className="font-headline text-headline-md text-on-surface">
              {selectedRiddle
                ? selectedRiddle.objectName
                : activeHotspot === "drawer"
                  ? "Teacher's Locked Drawer"
                  : activeHotspot === "key"
                    ? "Classroom Key"
                    : activeHotspot === "door"
                      ? "Classroom Exit Door"
                      : "Inspect Classroom Clues"}
            </h2>
          </div>

          {activeHotspot && (
            <button
              type="button"
              onClick={onClosePanel}
              aria-label="Close inspection panel"
              className="w-10 h-10 rounded-md bg-surface-container-low border border-outline-variant hover:border-primary flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer shrink-0"
            >
              <X size={18} aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Riddle Mode */}
        {selectedRiddle && (
          <div className="flex flex-col gap-gutter-md">
            {(() => {
              const isSolved = classroom.solvedIds.includes(selectedRiddle.id as never);
              const isHinted = classroom.hintedIds.includes(selectedRiddle.hintId);

              return (
                <>
                  <div className="flex items-center justify-between gap-gutter-xs">
                    <span className="font-mono text-mono-sm text-on-surface-variant uppercase">
                      Riddle Seal
                    </span>
                    {isSolved ? (
                      <Badge
                        variant="success"
                        size="sm"
                        icon={<CheckCircle2 size={14} aria-hidden="true" />}
                      >
                        Solved • {selectedRiddle.canonicalAnswer}
                      </Badge>
                    ) : (
                      <Badge variant="gold" size="sm">
                        Unsolved
                      </Badge>
                    )}
                  </div>

                  <p className="font-body text-body-md text-on-surface-variant">
                    {selectedRiddle.discoveryFlavor}
                  </p>

                  <blockquote className="rounded-lg bg-surface-container-low border border-primary/35 p-gutter-md font-headline text-title-md text-on-surface">
                    “{selectedRiddle.question}”
                  </blockquote>

                  {isHinted && (
                    <div
                      data-testid="riddle-hint-box"
                      className="rounded-lg bg-gold-container/50 border border-gold/45 p-gutter-sm flex items-start gap-gutter-xs"
                    >
                      <Lightbulb
                        size={17}
                        className="text-gold shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <p className="font-body text-body-sm text-on-gold-container">
                        <strong>Hint:</strong> {selectedRiddle.hint}
                      </p>
                    </div>
                  )}

                  {isSolved ? (
                    <div className="rounded-lg bg-success-container/60 border border-success/45 p-gutter-md flex items-center justify-between gap-gutter-sm">
                      <div className="flex items-center gap-gutter-xs text-on-success-container">
                        <CheckCircle2 size={18} aria-hidden="true" />
                        <span className="font-body text-body-sm font-medium">
                          Answer accepted:{" "}
                          <strong>{selectedRiddle.canonicalAnswer}</strong>
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="utility"
                        size="sm"
                        onClick={onClosePanel}
                      >
                        Close
                      </Button>
                    </div>
                  ) : (
                    <RiddleAnswerForm
                      key={selectedRiddle.id}
                      riddle={selectedRiddle}
                      isHinted={isHinted}
                      onSubmitAnswer={onSubmitAnswer}
                      onRevealHint={onRevealHint}
                      onClosePanel={onClosePanel}
                    />
                  )}
                </>
              );
            })()}
          </div>
        )}

        {/* Drawer Mode */}
        {activeHotspot === "drawer" && (
          <div className="flex flex-col gap-gutter-md">
            <p className="font-body text-body-md text-on-surface-variant">
              {!classroom.drawerUnlocked
                ? `Three brass riddle latches secure the teacher's desk drawer. Solved: ${classroom.solvedIds.length} / 3.`
                : classroom.drawerOpened
                  ? classroom.keyCollected
                    ? "The drawer stands open. You have already claimed the Classroom Key inside."
                    : "The latches clicked open! A brass Classroom Key rests inside the drawer."
                  : "All 3 riddle seals are broken! Pull open the Teacher's Drawer."}
            </p>

            {!classroom.drawerOpened ? (
              <Button
                type="button"
                variant={classroom.drawerUnlocked ? "primary" : "utility"}
                size="lg"
                fullWidth
                onClick={onOpenDrawer}
                leftIcon={
                  classroom.drawerUnlocked ? (
                    <LockOpen size={18} aria-hidden="true" />
                  ) : (
                    <Lock size={18} aria-hidden="true" />
                  )
                }
              >
                {classroom.drawerUnlocked
                  ? "Open Teacher's Drawer"
                  : `Drawer Locked (${classroom.solvedIds.length}/3 Solved)`}
              </Button>
            ) : !classroom.keyCollected ? (
              <Button
                type="button"
                variant="primary"
                size="lg"
                fullWidth
                onClick={onCollectKey}
                leftIcon={<KeyRound size={18} aria-hidden="true" />}
              >
                Collect Classroom Key
              </Button>
            ) : (
              <Button
                type="button"
                variant="secondary"
                size="lg"
                fullWidth
                onClick={onUnlockDoor}
                leftIcon={<DoorOpen size={18} aria-hidden="true" />}
              >
                Go to Exit Door
              </Button>
            )}
          </div>
        )}

        {/* Key Mode */}
        {activeHotspot === "key" && (
          <div className="flex flex-col gap-gutter-md">
            <p className="font-body text-body-md text-on-surface-variant">
              {classroom.keyCollected
                ? "The brass Classroom Key is safely stored in your inventory. Use it to unlock the Classroom Exit Door."
                : "A heavy brass Classroom Key engraved with Room 204 gleams inside the open drawer."}
            </p>
            {!classroom.keyCollected ? (
              <Button
                type="button"
                variant="primary"
                size="lg"
                fullWidth
                onClick={onCollectKey}
                leftIcon={<KeyRound size={18} aria-hidden="true" />}
              >
                Collect Classroom Key
              </Button>
            ) : (
              <Button
                type="button"
                variant="primary"
                size="lg"
                fullWidth
                onClick={onUnlockDoor}
                leftIcon={<DoorOpen size={18} aria-hidden="true" />}
              >
                Unlock Classroom Exit Door
              </Button>
            )}
          </div>
        )}

        {/* Door Mode */}
        {activeHotspot === "door" && (
          <div className="flex flex-col gap-gutter-md">
            <p className="font-body text-body-md text-on-surface-variant">
              {classroom.keyCollected
                ? "You hold the brass Classroom Key. Unlock the heavy oak door to escape into the hallway toward the Library."
                : "The Classroom Exit Door is deadbolted from the outside. You need the Classroom Key from the teacher's drawer."}
            </p>
            <Button
              type="button"
              variant={classroom.keyCollected ? "primary" : "utility"}
              size="lg"
              fullWidth
              onClick={onUnlockDoor}
              leftIcon={
                classroom.keyCollected ? (
                  <LockOpen size={18} aria-hidden="true" />
                ) : (
                  <Lock size={18} aria-hidden="true" />
                )
              }
            >
              {classroom.keyCollected
                ? "Unlock Classroom Exit Door"
                : "Locked — Requires Classroom Key"}
            </Button>
          </div>
        )}

        {/* Idle / Overview Mode */}
        {!activeHotspot && (
          <div className="flex flex-col gap-gutter-sm">
            <p className="font-body text-body-md text-on-surface-variant">
              Click any glowing object in Room 204—the{" "}
              <strong className="text-on-surface">Blackboard</strong>,{" "}
              <strong className="text-on-surface">Student Notebook</strong>, or{" "}
              <strong className="text-on-surface">School Textbook</strong>—to
              solve all 3 riddles and unlock the Teacher&apos;s Drawer.
            </p>

            <div className="flex flex-col gap-gutter-xs pt-1">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                Clue Checklist ({classroom.solvedIds.length} / 3)
              </span>
              {CLASSROOM_RIDDLES.map((riddle) => {
                const solved = classroom.solvedIds.includes(riddle.id as never);
                return (
                  <button
                    key={riddle.id}
                    type="button"
                    onClick={() => onSelectRiddle(riddle.id)}
                    className={`w-full min-h-[44px] px-gutter-md py-gutter-xs rounded-md border flex items-center justify-between text-left transition-colors cursor-pointer ${
                      solved
                        ? "bg-success-container/35 border-success/40 text-on-surface"
                        : "bg-surface-container-low border-outline-variant hover:border-primary text-on-surface"
                    }`}
                  >
                    <span className="font-label text-label-md">
                      {riddle.objectName}
                    </span>
                    <span
                      className={`font-mono text-mono-sm ${
                        solved ? "text-success" : "text-gold"
                      }`}
                    >
                      {solved ? riddle.canonicalAnswer : "Inspect"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Live Feedback Region */}
      <div
        role="status"
        aria-live="polite"
        data-testid="classroom-feedback"
        className={`mt-gutter-md rounded-md px-gutter-md py-gutter-sm border font-body text-body-sm ${getFeedbackClasses(feedbackKind)}`}
      >
        {feedbackMessage ??
          (classroom.keyCollected
            ? "You have the Classroom Key! Click the Classroom Exit Door to escape."
            : classroom.drawerOpened
              ? "Drawer opened! Collect the glowing Classroom Key."
              : classroom.drawerUnlocked
                ? "All 3 riddles solved! Open the Teacher's Drawer."
                : "Inspect the Blackboard, Notebook, or Textbook to begin.")}
      </div>
    </Card>
  );
}
