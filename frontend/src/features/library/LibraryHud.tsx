"use client";

import { useRouter } from "next/navigation";
import { Clock, KeyRound, Map, Pause, Settings, Sparkles, Volume2, VolumeX } from "lucide-react";
import { AvatarPortrait } from "@/components/game/AvatarPortrait";
import { SettingsOverlay } from "@/components/game/SettingsOverlay";
import { INVENTORY_ITEM_LABELS } from "@/data";
import { audioService } from "@/services";
import { useGameStore } from "@/stores";
import styles from "./LibraryTrials.module.css";

export function LibraryHud({ score, elapsed, cleared, hasKey, hidden, settings, onSettingsChange }: {
  score: number;
  elapsed: string;
  cleared: number;
  hasKey: boolean;
  hidden: boolean;
  settings: boolean;
  onSettingsChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const player = useGameStore((state) => state.playerName);
  const avatarId = useGameStore((state) => state.avatarId);
  const inventory = useGameStore((state) => state.inventory);
  const preferences = useGameStore((state) => state.soundPreferences);
  const toggleMusic = useGameStore((state) => state.toggleMusic);
  const toggleSfx = useGameStore((state) => state.toggleSfx);
  const toggleMotion = useGameStore((state) => state.toggleReducedMotion);
  const resetProgress = useGameStore((state) => state.resetProgress);
  const soundOn = preferences.musicEnabled;
  const items = inventory.map((item) => INVENTORY_ITEM_LABELS[item]);
  if (hasKey) items.push("Enchanted Library key");

  function openSettings() {
    audioService.playSfx("click");
    onSettingsChange(true);
  }

  function showMap() {
    audioService.playSfx("click");
    router.push("/map");
  }

  return (
    <>
      <header className={styles.libraryHud} data-testid="library-hud" data-hidden={hidden} inert={hidden}>
        <div className={styles.identity}>
          <span className={styles.portrait}><AvatarPortrait avatarId={avatarId} size="sm" /></span>
          <span title={player}>{player || "Student"}</span>
        </div>
        <div className={styles.telemetry} aria-label="Library status">
          <span aria-label={`Room score ${score} out of 100`} aria-live="polite"><Sparkles aria-hidden="true" /> {score}<small>/100</small></span>
          <span aria-label={`Elapsed time ${elapsed}`}><Clock aria-hidden="true" /> {elapsed}</span>
          <span className={styles.trialMarks} role="progressbar" aria-label="Library trials" aria-valuemin={0} aria-valuemax={3} aria-valuenow={cleared} title={`${cleared} of 3 trials cleared`}>
            {[1, 2, 3].map((trial) => <i key={trial} data-cleared={trial <= cleared} />)}
          </span>
          {items.length > 0 && (
            <span className={styles.inventoryMark} aria-label={`Inventory: ${items.join(", ")}`} title={items.join(" · ")}>
              <KeyRound aria-hidden="true" />{hasKey && <small>Library key</small>}
            </span>
          )}
        </div>
        <nav className={styles.hudControls} aria-label="Library controls">
          <button type="button" title={soundOn ? "Mute music" : "Unmute music"} aria-label={soundOn ? "Mute music" : "Unmute music"}
            onClick={() => { audioService.playSfx("click"); toggleMusic(); }}>
            {soundOn ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
          </button>
          <button type="button" title="Game settings" aria-label="Game settings" onClick={openSettings}><Settings aria-hidden="true" /></button>
          <button type="button" title="Pause game" aria-label="Pause game" onClick={openSettings}><Pause aria-hidden="true" /></button>
          <button type="button" title="Return to map" aria-label="Return to map" onClick={showMap}><Map aria-hidden="true" /></button>
        </nav>
      </header>
      <SettingsOverlay open={settings && !hidden} onClose={() => onSettingsChange(false)}
        musicEnabled={preferences.musicEnabled} sfxEnabled={preferences.sfxEnabled}
        reducedMotion={preferences.reducedMotion}
        onToggleMusic={toggleMusic} onToggleSfx={toggleSfx} onToggleReducedMotion={toggleMotion}
        onOpenHowToPlay={() => { onSettingsChange(false); router.push("/instructions"); }}
        onReturnToMap={showMap} onReturnHome={() => router.push("/")}
        onRestartGame={() => { resetProgress(); router.push("/"); }} />
    </>
  );
}
