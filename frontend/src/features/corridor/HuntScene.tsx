"use client";

import Image from "next/image";
import { preload } from "react-dom";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, ArrowUp, Footprints, KeyRound, Shield } from "lucide-react";
import { LevelCompletion } from "@/components/game";
import { formatElapsedTime } from "@/engine";
import { corridorMazeFor, directions, huntCol, huntDistance, huntPath, huntScore, HUNT_TICK_MS,
  type HuntCommand, type HuntDirection, type HuntMode, type HuntState } from "@/engine/corridorHunt";
import { audioService } from "@/services";
import { useGameStore } from "@/stores";
import { getCompletionPercentage } from "@/utils";
import { corridorArt, corridorLayer, hintDirection, HuntBoard, HuntMiniMap } from "./HuntBoard";
import { HuntControls, HuntHud } from "./HuntControls";
import { LabDoorCinematic } from "./LabDoorCinematic";
import { DoorwayStill } from "@/components/animations/DoorTransition";
import { LAB_DOOR } from "@/data/doorTransitions";
import styles from "./HuntScene.module.css";

const WARNING = "It cannot see everything. But it hears everything. Stay in the shadows, find the key, and whatever you do... don't let it catch you.";
const keyboardDirections: Record<string, HuntDirection> = {
  w: "up", a: "left", s: "down", d: "right", arrowup: "up", arrowleft: "left", arrowdown: "down", arrowright: "right",
};
const signals: Partial<Record<NonNullable<HuntState["signal"]>, string>> = {
  glass: "Glass breaks underfoot.", curse: "A cursed tile took 5 points.", warning: "A shutter is about to shift.",
  wall: "The shortcuts have shifted.", hide: "You slip inside the locker.", unhide: "You ease the locker open.",
  key: "Security Key collected. The hunter is closing in.", capture: "Caught. −10 points. Returning to the checkpoint.",
  locked: "The Laboratory door needs the Security Key.",
};

function playTick(previous: HuntState, next: HuntState) {
  if (next.player !== previous.player && !previous.captureAt) audioService.playCorridorCue(next.mode);
  if (next.monster !== previous.monster && huntDistance(next.monster, next.player) <= 7) {
    audioService.playCorridorCue("monster", (huntCol(next.monster) - huntCol(next.player)) / 5);
  }
  if (next.mood === "chase" && previous.mood !== "chase") audioService.playCorridorCue("growl", (huntCol(next.monster) - huntCol(next.player)) / 5);
  if (next.signal === "hide" || next.signal === "unhide") audioService.playCorridorCue("locker");
  if (next.signal === "wall" || next.signal === "warning") audioService.playCorridorCue("shift");
  if (!previous.key && next.key) audioService.playCorridorCue("key");
  if (next.signal === "glass" || next.signal === "capture") audioService.playCorridorCue(next.signal);
  if (next.signal === "curse") audioService.playSfx("trap");
  if (next.signal === "hint") audioService.playSfx("hint");
  const danger = next.mood === "chase" ? 1 : next.mood === "suspicious" ? .47 : next.mood === "search" ? .3 : .06;
  audioService.updateCorridorDanger(danger);
}

export function HuntScene() {
  const router = useRouter();
  const seed = useGameStore(s => s.challengeSeeds?.sessionSeed);
  const state = useGameStore(s => s.corridorHunt.snapshot);
  const begin = useGameStore(s => s.beginCorridorHunt);
  const advance = useGameStore(s => s.advanceCorridorHunt);
  const avatar = useGameStore(s => s.avatarId);
  const settingsReduced = useGameStore(s => s.soundPreferences.reducedMotion);
  const reduced = Boolean(useReducedMotion() || settingsReduced);
  const completeLevels = useGameStore(s => s.completedLevels);
  const recordedScore = useGameStore(s => s.levelScores[3]);
  const totalScore = useGameStore(s => s.totalScore);
  const sync = useGameStore(s => s.levelSyncStatus[3]);
  const syncError = useGameStore(s => s.levelSyncErrors[3]);
  const submit = useGameStore(s => s.syncLevelCompletionAction);
  const completed = completeLevels.includes(3);
  const maze = seed ? corridorMazeFor(seed) : null;
  const [paused, setPaused] = useState(false);
  const [mode, setMode] = useState<HuntMode>("walk");
  const [handoff, setHandoff] = useState(() => Boolean(state?.escaped && !completed));
  // Unlock cinematic first; the score screen only appears once the server has confirmed the room.
  const [cinematicDone, setCinematicDone] = useState(false);
  const finishCinematic = useCallback(() => setCinematicDone(true), []);
  const holding = handoff && !(cinematicDone && completed);

  const handoffStartedAt = useRef<number | null>(null);
  const [message, setMessage] = useState("");
  const [hint, setHint] = useState<{ cell: number; phase: HuntState["phase"]; key: boolean; direction?: HuntDirection } | null>(null);
  const [keyFlash, setKeyFlash] = useState(false);
  const movement = useRef(new Map<string, HuntDirection>());
  const nextMove = useRef<HuntDirection | null>(null);
  const commands = useRef<("interact" | "light" | "hint")[]>([]);
  const modifiers = useRef({ run: false, sneak: false });
  const modeRef = useRef<HuntMode>("walk");
  const escaped = Boolean(state?.escaped);
  const started = state !== null;
  const playing = started && !escaped && !completed;

  const clearInput = useCallback(() => {
    movement.current.clear();
    nextMove.current = null;
    commands.current.length = 0;
    modifiers.current = { run: false, sneak: false };
  }, []);

  const chooseMode = useCallback((selected: HuntMode) => {
    modeRef.current = selected;
    setMode(selected);
  }, []);

  const setDirection = useCallback((token: string, direction: HuntDirection | null) => {
    if (!direction) movement.current.delete(token);
    else {
      movement.current.set(token, direction);
      nextMove.current = direction;
    }
  }, []);

  const queue = useCallback((action: "interact" | "light" | "hint") => {
    if (commands.current.length < 4) commands.current.push(action);
    audioService.resumeStoryAudio();
  }, []);

  const togglePause = useCallback((value: boolean) => {
    if (value) clearInput();
    setPaused(value);
  }, [clearInput]);

  useEffect(() => {
    preload(`${corridorArt}/laboratory-door.png`, { as: "image" });
    preload(corridorLayer("laboratory-leaf"), { as: "image" });
    for (const direction of directions) for (const frame of [0, 1]) {
      preload(corridorLayer(`player-${direction}-${frame}`), { as: "image" });
      preload(corridorLayer(`monster-${direction}-${frame}`), { as: "image" });
    }
  }, []);

  useEffect(() => {
    if (completed && !holding) return;
    audioService.startCorridorAudio();
    return () => audioService.stopCorridorAudio();
  }, [completed, holding]);

  useEffect(() => {
    if (state?.escaped && handoffStartedAt.current === null) {
      handoffStartedAt.current = Date.now();
    }
  }, [state?.escaped]);

  useEffect(() => {
    function visibility() {
      if (document.hidden) clearInput();
      audioService.pauseCorridorAudio(paused || document.hidden);
    }
    visibility();
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("blur", clearInput);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("blur", clearInput);
    };
  }, [clearInput, paused]);

  useEffect(() => {
    if (!playing || paused) return;
    function onDown(event: KeyboardEvent) {
      const key = event.key.toLowerCase();
      if ((event.target as HTMLElement)?.closest("input, textarea, [role=dialog], [contenteditable]")) return;
      const direction = keyboardDirections[key];
      if (direction) {
        event.preventDefault();
        if (!event.repeat) setDirection(key, direction);
        audioService.resumeStoryAudio();
      } else if (key === "shift") modifiers.current.run = true;
      else if (key === "control") modifiers.current.sneak = true;
      else if (!event.repeat && !event.metaKey && !event.altKey) {
        if (key === "c") {
          event.preventDefault();
          chooseMode(modeRef.current === "sneak" ? "walk" : "sneak");
        } else if (key === "f" || key === "e") {
          event.preventDefault();
          queue(key === "f" ? "light" : "interact");
        } else if (key === "escape") togglePause(true);
      }
    }
    function onUp(event: KeyboardEvent) {
      const key = event.key.toLowerCase();
      setDirection(key, null);
      if (key === "shift") modifiers.current.run = false;
      if (key === "control") modifiers.current.sneak = false;
    }
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, [chooseMode, paused, playing, queue, setDirection, togglePause]);

  useEffect(() => {
    if (!playing || paused || !maze) return;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      const previous = useGameStore.getState().corridorHunt.snapshot;
      if (!previous || previous.escaped) return;
      const direction = Array.from(movement.current.values()).at(-1) ?? nextMove.current;
      const selected = modifiers.current.sneak ? "sneak" : modifiers.current.run ? "run" : modeRef.current;
      const action: HuntCommand = commands.current.shift() ?? (direction ? `${selected}-${direction}` : "idle");
      const current = advance(action);
      if (!current) return;
      if (action !== "interact" && action !== "light" && action !== "hint" && (current.player !== previous.player
        || previous.hidden || current.tick >= previous.moveAt)) nextMove.current = null;
      playTick(previous, current);
      if (!previous.key && current.key) setKeyFlash(true);
      if (current.signal === "hint") {
        const destination = current.key ? maze.exit : maze.key;
        const next = huntPath(maze, current.phase, current.player, destination)[1];
        const direction = next === undefined ? undefined : hintDirection(current.player, next);
        setHint({ cell: current.player, phase: current.phase, key: current.key, direction });
        setMessage("");
      } else if (current.signal && signals[current.signal]) {
        setMessage(signals[current.signal]!);
      } else if (previous.captureAt && !current.captureAt) {
        setMessage("Checkpoint reached. You are briefly protected.");
      }
      if (current.escaped) {
        clearInput();
        handoffStartedAt.current = Date.now();
        setHandoff(true);
      }
    }, HUNT_TICK_MS);
    return () => window.clearInterval(timer);
  }, [advance, clearInput, maze, paused, playing]);

  useEffect(() => {
    if (escaped && !completed && sync === "idle") void submit(3);
  }, [completed, escaped, submit, sync]);


  const elapsed = formatElapsedTime(0, (state?.tick ?? 0) * HUNT_TICK_MS);
  const localScore = state ? huntScore(state) : 0;
  if ((completed || escaped) && !holding) return (
    <main className={styles.stage} data-reduced={reduced}>
      <Image className={styles.background} src={`${corridorArt}/corridor-background.png`} fill alt="" />
      <div className={styles.summary}>
        <LevelCompletion completedLevel={3} roomTitle="Corridor Escaped!" roomBadge="Room 3 of 4 Cleared"
          subtitle="You outlasted the hunter and unlocked the Laboratory."
          pointsEarned={completed ? recordedScore : localScore} primaryPenaltyLabel="Cursed tiles and captures"
          wrongAnswersCount={(state?.traps ?? 0) + (state?.captures ?? 0)}
          wrongAnswerDeduction={(state?.traps ?? 0) * 5 + (state?.captures ?? 0) * 10}
          hintsUsedCount={Number(Boolean(state?.hintedBefore)) + Number(Boolean(state?.hintedAfter))}
          hintDeduction={(Number(Boolean(state?.hintedBefore)) + Number(Boolean(state?.hintedAfter))) * 5}
          completionTimeFormatted={elapsed} totalScore={completed ? totalScore : totalScore + localScore}
          progressPercent={getCompletionPercentage(completed ? completeLevels : [...completeLevels, 3])}
          nextRoomUnlockedLabel="The Science Laboratory is unlocked." rewardBadgeText="Security Key added to your inventory."
          isReviewMode={completed} syncStatus={sync} syncError={syncError} onRetrySync={() => void submit(3)}
          backdrop={<DoorwayStill layers={LAB_DOOR.layers} />}
          onContinueAdventure={() => router.push("/game/laboratory")} onReturnToMap={() => router.push("/map")} />
      </div>
    </main>
  );

  const atLocker = Boolean(state && maze?.lockers.includes(state.player));
  const atKey = Boolean(state && !state.key && state.player === maze?.key);
  const atDoor = Boolean(state && state.player === maze?.exit);
  const activeHint = hint && state && hint.cell === state.player && hint.phase === state.phase && hint.key === state.key && !state.captureAt ? hint : null;
  const interaction = state?.hidden ? "Leave the locker" : atKey ? "Collect the Security Key"
    : atDoor ? (state?.key ? "Unlock the Laboratory" : "The exit needs the Security Key") : atLocker ? "Hide in the locker" : null;

  return (
    <main className={styles.stage} data-reduced={reduced} data-danger={state?.mood === "chase"}>
      <Image className={styles.background} src={`${corridorArt}/corridor-background.png`} fill sizes="100vw" alt="" preload />
      <div className={styles.air} aria-hidden="true" />
      {escaped && <LabDoorCinematic reduced={reduced} onDone={finishCinematic} status={sync === "error"
        ? <><p>{syncError}</p><button type="button" onClick={() => void submit(3)}>Retry confirmation</button></>
        : cinematicDone && !completed ? <p>Confirming your escape…</p> : null} />}
      {!started && (
        <motion.section className={styles.intro} initial={reduced ? false : { opacity: .45 }} animate={{ opacity: 1 }}>
          <h1>The Monster&apos;s Hunt</h1>
          <p>{WARNING}</p>
          <button type="button" data-prominent disabled={!maze} onClick={() => {
            audioService.startCorridorAudio();
            audioService.playCorridorCue("walk");
            audioService.playCorridorCue("growl", -.45);
            audioService.playCorridorCue("whisper", .5);
            begin();
          }}>Enter the hunt <ArrowRight size={18} aria-hidden /></button>
          <span><Footprints size={15} aria-hidden /> WASD or arrows to move · Shift to run · C or Ctrl to sneak · E to interact · F for light</span>
          {!maze && <p role="status">The campaign seed is unavailable.</p>}
        </motion.section>
      )}
      {state && maze && !escaped && <HuntBoard maze={maze} state={state} avatar={avatar} reduced={reduced} hint={activeHint?.direction} />}
      {state && (
        <div className={styles.hudWrap} data-fading={escaped} inert={escaped}>
          <HuntHud state={state} elapsed={elapsed} paused={paused} setPaused={togglePause} />
        </div>
      )}
      {state && maze && !escaped && (
        <>
          <HuntMiniMap maze={maze} state={state} />
          <div className={styles.notice} aria-live="polite">
            {interaction ? <p className={styles.verb}><kbd>E</kbd> {interaction}</p>
              : state.tick < state.guardUntil ? <p className={styles.verb}><Shield size={15} /> Checkpoint protection</p>
              : null}
            {activeHint && <p className={styles.hintMessage} data-testid="hunt-hint" data-direction={activeHint.direction}>
              {activeHint.direction && <ArrowUp aria-hidden="true" />}
              {activeHint.key ? "Exit hint" : "Key hint"} · {activeHint.direction ? `Go ${activeHint.direction}` : "Interact here"} (−5 points)
            </p>}
            <p>{message}</p>
          </div>
          <HuntControls mode={mode} flashlight={state.flashlight} canHint={state.key ? !state.hintedAfter : !state.hintedBefore}
            onMode={chooseMode} onDirection={setDirection} onAction={queue} />
          {!!state.captureAt && <div className={styles.capture} role="status">The hunter caught you</div>}
          {keyFlash && <div className={styles.keyFlash} aria-hidden="true" onAnimationEnd={() => setKeyFlash(false)}><KeyRound size={70} /></div>}
        </>
      )}
    </main>
  );
}
