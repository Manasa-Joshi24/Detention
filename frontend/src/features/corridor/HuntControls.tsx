"use client";

import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, BatteryMedium, Ear, Eye, Flashlight, Footprints,
  KeyRound, Map, Moon, Pause, Settings, Timer, Volume2, VolumeX, Zap } from "lucide-react";
import type { PointerEvent } from "react";
import { useRouter } from "next/navigation";
import { AvatarPortrait } from "@/components/game/AvatarPortrait";
import { SettingsOverlay } from "@/components/game/SettingsOverlay";
import { HUNT_BATTERY, HUNT_ENERGY, huntScore, type HuntDirection, type HuntMode, type HuntState } from "@/engine/corridorHunt";
import { audioService } from "@/services";
import { useGameStore } from "@/stores";
import styles from "./HuntScene.module.css";

const directionIcons = { up: ArrowUp, right: ArrowRight, down: ArrowDown, left: ArrowLeft };
const moods = { patrol: "Patrolling", suspicious: "Investigating sound", chase: "In pursuit", search: "Searching" };

export function HuntHud({ state, elapsed, paused, setPaused }: {
  state: HuntState; elapsed: string; paused: boolean; setPaused: (paused: boolean) => void;
}) {
  const router = useRouter();
  const player = useGameStore(s => s.playerName);
  const avatar = useGameStore(s => s.avatarId);
  const prefs = useGameStore(s => s.soundPreferences);
  const toggleMusic = useGameStore(s => s.toggleMusic);
  const toggleSfx = useGameStore(s => s.toggleSfx);
  const toggleMotion = useGameStore(s => s.toggleReducedMotion);
  const reset = useGameStore(s => s.resetProgress);

  return <>
    <header className={styles.hud} aria-label="Corridor status" data-testid="hunt-hud">
      <div className={styles.identity}><span><AvatarPortrait avatarId={avatar} size="sm" /></span><strong>{player}</strong></div>
      <div className={styles.meters}>
        <span aria-live="polite" aria-label={`Room score ${huntScore(state)} out of 100`}><b>{huntScore(state)}</b><small>/100</small></span>
        <span aria-label={`Elapsed time ${elapsed}`}><Timer /> {elapsed}</span>
        <span aria-label={`Energy ${state.energy} of ${HUNT_ENERGY}`}><Zap /> {state.energy}<small>/{HUNT_ENERGY}</small></span>
        <span aria-label={`Noise ${state.noise} out of twelve`}><Ear /> {state.noise}<small>/12</small></span>
        <span aria-label={`Flashlight battery ${Math.round(100 * state.battery / HUNT_BATTERY)} percent`}><BatteryMedium /> {Math.round(100 * state.battery / HUNT_BATTERY)}%</span>
      </div>
      <nav className={styles.nav} aria-label="Corridor controls">
        <button title={prefs.musicEnabled ? "Mute music" : "Unmute music"} aria-label={prefs.musicEnabled ? "Mute music" : "Unmute music"} onClick={toggleMusic}>
          {prefs.musicEnabled ? <Volume2 /> : <VolumeX />}
        </button>
        <button title="Settings" aria-label="Game settings" onClick={() => setPaused(true)}><Settings /></button>
        <button title="Pause" aria-label="Pause game" onClick={() => setPaused(true)}><Pause /></button>
        <button title="Return to map" aria-label="Return to map" onClick={() => router.push("/map")}><Map /></button>
      </nav>
    </header>
    <div className={styles.objective}>
      <h1>The Monster&apos;s Hunt</h1>
      <p>{state.key ? "Unlock the Laboratory" : "Find the Security Key"}</p>
      <div className={styles.tags}>
        <span data-danger={state.mood === "chase"}><Eye size={14} aria-hidden /> {moods[state.mood]}</span>
        <span data-collected={state.key}><KeyRound size={14} aria-hidden /> {state.key ? "Key in inventory" : "Key missing"}</span>
      </div>
    </div>
    <SettingsOverlay open={paused} onClose={() => setPaused(false)} musicEnabled={prefs.musicEnabled}
      sfxEnabled={prefs.sfxEnabled} reducedMotion={prefs.reducedMotion} onToggleMusic={toggleMusic}
      onToggleSfx={toggleSfx} onToggleReducedMotion={toggleMotion}
      onReturnToMap={() => router.push("/map")} onOpenHowToPlay={() => router.push("/instructions")}
      onReturnHome={() => router.push("/")} onRestartGame={() => { reset(); router.push("/"); }} />
  </>;
}

export function HuntControls({ mode, flashlight, canHint, onMode, onDirection, onAction }: {
  mode: HuntMode; flashlight: boolean; canHint: boolean;
  onMode: (mode: HuntMode) => void;
  onDirection: (token: string, direction: HuntDirection | null) => void;
  onAction: (action: "interact" | "light" | "hint") => void;
}) {
  function press(event: PointerEvent<HTMLButtonElement>, direction: HuntDirection) {
    event.currentTarget.setPointerCapture(event.pointerId);
    onDirection(`touch-${event.pointerId}`, direction);
    audioService.resumeStoryAudio();
  }
  function release(event: PointerEvent<HTMLButtonElement>) {
    onDirection(`touch-${event.pointerId}`, null);
  }
  return (
    <div className={styles.controls}>
      <div className={styles.dpad} aria-label="Movement">
        {Object.entries(directionIcons).map(([id, Icon]) => {
          const direction = id as HuntDirection;
          return <button key={id} className={styles.direction} data-dir={id} type="button"
            aria-label={`Move ${id}`} onPointerDown={event => press(event, direction)}
            onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
            onClick={event => { if (event.detail === 0) {
              onDirection(`keyboard-${id}`, direction);
              onDirection(`keyboard-${id}`, null);
            } }}><Icon size={21} aria-hidden /></button>;
        })}
      </div>
      <div className={styles.actions}>
        <div className={styles.tools}>
          <button type="button" aria-pressed={mode === "run"} onClick={() => onMode(mode === "run" ? "walk" : "run")}><Footprints size={17} aria-hidden /> Run</button>
          <button type="button" aria-pressed={mode === "sneak"} onClick={() => onMode(mode === "sneak" ? "walk" : "sneak")}><Moon size={17} aria-hidden /> Sneak</button>
          <button type="button" aria-pressed={flashlight} onClick={() => onAction("light")}><Flashlight size={17} aria-hidden /> Light</button>
        </div>
        <div className={styles.tools}>
          <button type="button" data-prominent onClick={() => onAction("interact")}><KeyRound size={17} aria-hidden /> Interact</button>
          <button type="button" disabled={!canHint} onClick={() => onAction("hint")}>Hint (−5)</button>
        </div>
      </div>
    </div>
  );
}
