"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { DoorOpen, Home, KeyRound, LockKeyhole, MapPin, RotateCcw, TicketCheck, UnlockKeyhole } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { GameHud, RouteGuard, SchoolMapCanvas } from "@/components/game";
import { PortalArtwork, ROOM_ICONS, STATUS_LABELS, type PortalId } from "@/components/game/RoomPortal";
import styles from "@/components/game/CinematicMap.module.css";
import { HauntedButton, Toast } from "@/components/ui";
import { LEVEL_METADATA_BY_ID, LEVEL_METADATA_LIST } from "@/data";
import { useReturnToHome } from "@/hooks";
import { audioService } from "@/services";
import { readMapVolumes, saveMapVolumes, type MapVolumes } from "@/services/mapAudio";
import { useGameStore } from "@/stores";
import type { LevelId, LevelMetadata } from "@/types";
import { getRoomVisualState } from "@/utils";

const LEVEL_IDS = LEVEL_METADATA_LIST.map(level => level.id);
const NO_REVEALS = { unlocked: [] as LevelId[], completed: [] as LevelId[], gate: false };

interface MapProgress {
  id: string | null;
  unlocked: readonly LevelId[];
  completed: readonly LevelId[];
  gate: boolean;
}

// Memory only, so returning from a cleared room plays a reveal once and reloads do not replay it.
let lastMapProgress: MapProgress | undefined;

function roomLocked(level: LevelMetadata) {
  const previous = LEVEL_METADATA_LIST[level.id - 2];
  return previous
    ? `${level.shortName} is locked. Complete Room ${previous.id}: ${previous.shortName} first.`
    : `${level.shortName} is currently locked.`;
}

function useMapReveals(id: string | null, unlocked: readonly LevelId[], completed: readonly LevelId[], gate: boolean) {
  const [reveals, setReveals] = useState(NO_REVEALS);
  const reset = useRef(0);
  useEffect(() => {
    const previous = lastMapProgress;
    const current = { id, unlocked, completed, gate };
    if (!previous || previous.id !== id) {
      lastMapProgress = current;
      return;
    }
    const event = {
      unlocked: unlocked.filter(room => !previous.unlocked.includes(room)),
      completed: completed.filter(room => !previous.completed.includes(room)),
      gate: gate && !previous.gate,
    };
    if (!event.gate && !event.unlocked.length && !event.completed.length) {
      lastMapProgress = current;
      return;
    }
    const frame = requestAnimationFrame(() => {
      lastMapProgress = current;
      setReveals(event);
      if (event.gate) audioService.playMapCue("gate");
      else if (event.unlocked.length) audioService.playMapCue("reveal");
      else audioService.playSfx("victory");
      window.clearTimeout(reset.current);
      reset.current = window.setTimeout(() => setReveals(NO_REVEALS), 1650);
    });
    return () => cancelAnimationFrame(frame);
  }, [id, unlocked, completed, gate]);
  useEffect(() => () => window.clearTimeout(reset.current), []);
  return reveals;
}

function MapBackdrop() {
  const [fallback, setFallback] = useState(false);
  return <div className={styles.backdrop} aria-hidden="true">
    <div className={styles.hallCamera}>
      <Image src={fallback ? "/images/intro-05.png" : "/images/map/oakridge-hall.png"} alt=""
        fill sizes="100vw" loading="eager" fetchPriority="high" onError={() => setFallback(true)} />
    </div>
    <div className={styles.moonlight} />
    <div className={styles.branchShadows} />
    <div className={styles.candlelight} />
    <div className={styles.floorFog} />
    <div className={styles.dust}>
      {Array.from({ length: 15 }, (_, index) => <i key={index} style={{
        left: `${(index * 37 + 9) % 93}%`, top: `${18 + (index * 29 % 74)}%`,
        animationDelay: `-${index * .57}s`, animationDuration: `${8 + (index % 5)}s`,
      }} />)}
    </div>
  </div>;
}

function VolumeControls() {
  const [volumes, setVolumes] = useState(readMapVolumes);
  function change(key: keyof MapVolumes, value: number) {
    const next = { ...volumes, [key]: value };
    setVolumes(next);
    saveMapVolumes(next);
    audioService.updateMapAudioMix();
  }
  return <div className={styles.volumes}>
    {(["music", "effects"] as const).map(key => <label key={key}>
      <span>{key === "music" ? "Music volume" : "Sound effects volume"} <b>{volumes[key]}%</b></span>
      <input type="range" min="0" max="100" value={volumes[key]} onChange={event => change(key, +event.currentTarget.value)} />
    </label>)}
  </div>;
}

function SchoolMapContent() {
  const router = useRouter();
  const returnHome = useReturnToHome();
  const lockedParam = useSearchParams().get("locked");
  const sessionId = useGameStore(state => state.sessionId);
  const currentLevel = useGameStore(state => state.currentLevel);
  const unlocked = useGameStore(state => state.unlockedLevels);
  const completed = useGameStore(state => state.completedLevels);
  const scores = useGameStore(state => state.levelScores);
  const score = useGameStore(state => state.totalScore);
  const gameStatus = useGameStore(state => state.gameStatus);
  const mainGateUnlocked = useGameStore(state => state.mainGateUnlocked);
  const storedReduced = useGameStore(state => state.soundPreferences.reducedMotion);
  const osReduced = useReducedMotion();
  const reduced = Boolean(storedReduced || osReduced);
  const gateReady = mainGateUnlocked && LEVEL_IDS.every(room => completed.includes(room));

  const [selection, setSelection] = useState<{ id: LevelId; session: string | null; count: number }>();
  const active = completed.includes(currentLevel)
    ? LEVEL_IDS.find(id => unlocked.includes(id) && !completed.includes(id)) ?? currentLevel
    : currentLevel;
  const selected = selection?.session === sessionId && unlocked.includes(selection.id) ? selection.id : active;
  const objective = LEVEL_METADATA_BY_ID[selected];
  const stateByRoom = {
    1: getRoomVisualState(1, active, unlocked, completed),
    2: getRoomVisualState(2, active, unlocked, completed),
    3: getRoomVisualState(3, active, unlocked, completed),
    4: getRoomVisualState(4, active, unlocked, completed),
  };
  const stage = useRef<HTMLDivElement>(null);
  const blocked = useRef(false);
  const restoreControls = useRef(false);
  const leavingTimers = useRef<number[]>([]);
  const [entry, setEntry] = useState<{ target: PortalId; left: number; top: number; width: number; height: number; scale: number; dx: number; dy: number }>();
  const [notice, setNotice] = useState<string>();
  const [dismissed, setDismissed] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ id: PortalId; count: number }>();
  const lockedInUrl = LEVEL_METADATA_LIST.find(level => level.slug === lockedParam && !unlocked.includes(level.id));
  const message = notice ?? (lockedInUrl && lockedParam !== dismissed ? roomLocked(lockedInUrl) : undefined);
  const Reward = objective.rewardItem === "library_pass" ? TicketCheck : objective.rewardItem ? KeyRound : UnlockKeyhole;

  useEffect(() => {
    let started = false;
    const frame = requestAnimationFrame(() => {
      if (restoreControls.current) {
        restoreControls.current = false;
        blocked.current = false;
        setEntry(undefined);
        setSelection(undefined);
      }
      audioService.startMapAudio();
      started = true;
    });
    const timers = leavingTimers.current;
    return () => {
      cancelAnimationFrame(frame);
      if (started) {
        restoreControls.current = blocked.current;
        audioService.stopMapAudio();
      }
      timers.forEach(timer => window.clearTimeout(timer));
      timers.length = 0;
    };
  }, []);
  const reveals = useMapReveals(sessionId, unlocked, completed, gateReady);

  useEffect(() => {
    for (const id of unlocked) router.prefetch(`/game/${LEVEL_METADATA_BY_ID[id].slug}`);
    if (gateReady) router.prefetch(gameStatus === "completed" ? "/results" : "/escape");
  }, [gameStatus, gateReady, router, unlocked]);

  function reject(target: PortalId, cleared = completed.length) {
    audioService.playMapCue("rattle");
    setFeedback(previous => ({ id: target, count: (previous?.count ?? 0) + 1 }));
    setNotice(target === "gate"
      ? `Main Exit Gate is sealed (${cleared}/4 rooms cleared). Complete the remaining rooms to escape.`
      : roomLocked(LEVEL_METADATA_BY_ID[target]));
  }

  function select(target: PortalId) {
    if (blocked.current) return;
    if (target === "gate") {
      enter(target);
      return;
    }
    if (!useGameStore.getState().unlockedLevels.includes(target)) {
      reject(target);
      return;
    }
    audioService.playSfx("select");
    setNotice(undefined);
    setSelection(previous => ({ id: target, session: sessionId, count: (previous?.count ?? 0) + 1 }));
  }

  function enter(target: PortalId) {
    if (blocked.current) return;
    const accessible = () => {
      const state = useGameStore.getState();
      return state.sessionId === sessionId && (target === "gate"
        ? state.mainGateUnlocked && LEVEL_IDS.every(id => state.completedLevels.includes(id))
        : state.unlockedLevels.includes(target));
    };
    if (!accessible()) {
      reject(target, useGameStore.getState().completedLevels.length);
      return;
    }
    leavingTimers.current.forEach(timer => window.clearTimeout(timer));
    leavingTimers.current.length = 0;
    blocked.current = true;
    audioService.playSfx("click");
    audioService.playMapCue("portal");
    if (target === 2 || target === 3) {
      useGameStore.getState().setCurrentLevel(target);
      router.push(`/game/${LEVEL_METADATA_BY_ID[target].slug}`);
      return;
    }
    const rect = stage.current?.querySelector(`[data-portal="${target}"] .${styles.portalArt}`)?.getBoundingClientRect();
    const width = rect?.width || 180;
    const height = rect?.height || 110;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    // The action panel may be several screens below its room on a phone.
    const visible = rect && rect.bottom > 0 && rect.top < vh;
    const left = visible ? rect.left : (vw - width) / 2;
    const top = visible ? rect.top : (vh - height) / 2;
    setEntry({ target, left, top, width, height,
      scale: Math.max(vw / width, vh / height) * 1.06,
      dx: (vw - width) / 2 - left, dy: (vh - height) / 2 - top });

    leavingTimers.current.push(window.setTimeout(() => {
      if (!accessible()) {
        blocked.current = false;
        setEntry(undefined);
        reject(target, useGameStore.getState().completedLevels.length);
        return;
      }
      const state = useGameStore.getState();
      if (target === "gate") router.push(state.gameStatus === "completed" ? "/results" : "/escape");
      else {
        state.setCurrentLevel(target);
        router.push(`/game/${LEVEL_METADATA_BY_ID[target].slug}`);
      }
    }, reduced ? 140 : 980));
    leavingTimers.current.push(window.setTimeout(() => {
      blocked.current = false;
      setEntry(undefined);
    }, 4200));
  }

  function playAgain() {
    const state = useGameStore.getState();
    audioService.playSfx("click");
    if (state.sessionSource === "server") void state.playAgainSameProfileAsync();
    else state.playAgainSameProfile();
  }

  return (
    <div ref={stage} className={styles.stage} data-reduced={reduced} data-entering={Boolean(entry)}
      onPointerDownCapture={() => audioService.resumeStoryAudio()} onKeyDownCapture={() => audioService.resumeStoryAudio()}
      onPointerLeave={event => {
        event.currentTarget.style.removeProperty("--parallax-x");
        event.currentTarget.style.removeProperty("--parallax-y");
      }}
      onPointerMove={event => {
        if (reduced || event.pointerType !== "mouse") return;
        event.currentTarget.style.setProperty("--parallax-x", `${(event.clientX / window.innerWidth - .5) * -12}px`);
        event.currentTarget.style.setProperty("--parallax-y", `${(event.clientY / window.innerHeight - .5) * -8}px`);
      }}>
      <MapBackdrop />
      <div className={styles.sceneUi} inert={Boolean(entry)}>
        <GameHud cinematicMap={{ reduced, onHome: returnHome, volumeControls: <VolumeControls /> }} />
        <main className={styles.layout}>
          <SchoolMapCanvas levels={LEVEL_METADATA_LIST} scores={scores} levelStates={stateByRoom}
            selected={selected} completed={completed} unlocked={unlocked} gateReady={gateReady} escaped={gameStatus === "completed"}
            newUnlocks={reveals.unlocked} newClears={reveals.completed} gateOpened={reveals.gate} reduced={reduced}
            entryTarget={entry?.target} feedback={feedback} selection={selection?.count ?? 0}
            onSelect={select} onHover={() => audioService.playMapHover()} />
          <aside className={styles.sidebar} aria-label="Map objectives and route">
            <section className={`${styles.panel} ${styles.objective}`} aria-labelledby="objective-heading">
              <div className={styles.panelHeader}>
                <h2 id="objective-heading" className={styles.objectiveTag}>Current Objective</h2>
                <span>Max {objective.maxScore} pts</span>
              </div>
              <AnimatePresence initial={false} mode="wait">
                <motion.div key={selected} className={styles.objectiveContent}
                  initial={{ opacity: 0, y: reduced ? 0 : 5 }} animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: reduced ? 0 : -4 }} transition={{ duration: reduced ? 0 : .14 }}>
                  <h3>Level {objective.id}: {objective.name}</h3>
                  <p>{objective.description}</p>
                  <div className={styles.reward} data-collected={completed.includes(objective.id)}>
                    <span>{completed.includes(objective.id) ? "Reward collected" : "Reward"}</span>
                    <strong><Reward size={20} />{objective.rewardLabel}</strong>
                  </div>
                </motion.div>
              </AnimatePresence>
              <div className={styles.objectiveActions}>
                {gameStatus === "completed" ? (
                  <>
                    <HauntedButton variant="continue" fullWidth icon={<DoorOpen size={20} />} onClick={() => enter("gate")}>
                      View Final Results ({score}/400)
                    </HauntedButton>
                    <HauntedButton variant="howto" fullWidth icon={<RotateCcw size={17} />} onClick={playAgain}>Play Again</HauntedButton>
                  </>
                ) : (
                  <HauntedButton variant={gateReady ? "continue" : "start"} className={styles.enterButton}
                    fullWidth icon={<DoorOpen size={20} />} onClick={() => enter(gateReady ? "gate" : selected)}>
                    {gateReady ? "Escape School" : completed.includes(selected) ? "View Room" : "Enter Room"}
                  </HauntedButton>
                )}
              </div>
            </section>
            <section className={styles.panel} aria-labelledby="route-heading">
              <div className={styles.routeHeader}>
                <h2 id="route-heading"><MapPin size={18} /> Escape Route</h2>
                <button type="button" onClick={returnHome}><Home size={14} /> Return to Home</button>
              </div>
              <ol className={styles.routeList}>
                {LEVEL_METADATA_LIST.map(level => {
                  const state = stateByRoom[level.id];
                  const Icon = state === "locked" ? LockKeyhole : ROOM_ICONS[level.id];
                  return <li key={level.id} data-state={state} data-selected={selected === level.id}>
                    <button type="button" onClick={() => state === "locked" ? select(level.id) : enter(level.id)}>
                      <Icon size={15} aria-hidden="true" />
                      <strong>{level.id}. {level.shortName}</strong>
                      <span>{state === "completed" ? `${scores[level.id]}/${level.maxScore}` : STATUS_LABELS[state]}</span>
                      {state === "completed" && <span className="sr-only">Completed</span>}
                    </button>
                  </li>;
                })}
              </ol>
            </section>
          </aside>
        </main>
      </div>
      {entry && <motion.div className={styles.entry} aria-hidden="true" data-testid="map-portal-entry"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: reduced ? .08 : .18 }}>
        {!reduced && <motion.div className={styles.entryArtwork}
          style={{ left: entry.left, top: entry.top, width: entry.width, height: entry.height }}
          initial={{ scale: 1, x: 0, y: 0, opacity: 1 }}
          animate={{ scale: entry.scale, x: entry.dx, y: entry.dy, opacity: [1, 1, 0] }}
          transition={{ duration: .98, ease: [.45, .03, .35, 1], opacity: { duration: .98, times: [0, .7, 1] } }}>
          <PortalArtwork id={entry.target} />
        </motion.div>}
      </motion.div>}
      <Toast open={Boolean(message)} variant="warning" message={message ?? ""} autoDismissMs={5500}
        onDismiss={() => { setNotice(undefined); setDismissed(lockedParam); }} />
    </div>
  );
}

export default function SchoolMapPage() {
  return <RouteGuard requireRegistration requireIntro>
    <Suspense fallback={<div className="min-h-dvh grid place-items-center bg-surface text-on-surface">Loading Oakridge High School Map...</div>}>
      <SchoolMapContent />
    </Suspense>
  </RouteGuard>;
}
