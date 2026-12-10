"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Map, Settings, Volume2, VolumeX } from "lucide-react";
import { AvatarPortrait, SettingsOverlay } from "@/components/game";
import { audioService } from "@/services";
import { useGameStore } from "@/stores";
import type { AvatarId } from "@/types";
import styles from "./FinalResults.module.css";

/**
 * The scoreboard's slim HUD: who escaped, plus the map, music and settings
 * controls the full game HUD offered here before (same actions, same overlay).
 */
export function ResultsTopBar({ playerName, avatarId }: { playerName: string; avatarId: AvatarId }) {
  const router = useRouter();
  const soundPreferences = useGameStore((state) => state.soundPreferences);
  const toggleMusic = useGameStore((state) => state.toggleMusic);
  const toggleSfx = useGameStore((state) => state.toggleSfx);
  const toggleReducedMotion = useGameStore((state) => state.toggleReducedMotion);
  const resetProgress = useGameStore((state) => state.resetProgress);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const muted = !soundPreferences.musicEnabled;

  return (
    <>
      <div className={styles.topBar}>
        <p className={styles.player}>
          <span className={styles.playerAvatar}><AvatarPortrait avatarId={avatarId} size="sm" /></span>
          <span className={styles.playerName}>{playerName}</span>
        </p>
        <div className={styles.topActions}>
          <button type="button" className={styles.iconButton} aria-label="Return to Map" title="Return to School Map"
            onClick={() => { audioService.playSfx("click"); router.push("/map"); }}>
            <Map size={18} aria-hidden="true" />
          </button>
          <button type="button" className={styles.iconButton} aria-label="Toggle background music"
            aria-pressed={!muted} title={muted ? "Turn music on" : "Turn music off"}
            onClick={() => { audioService.playSfx("click"); toggleMusic(); }}>
            {muted ? <VolumeX size={18} aria-hidden="true" /> : <Volume2 size={18} aria-hidden="true" />}
          </button>
          <button type="button" className={styles.iconButton} aria-label="Open settings" title="Settings"
            onClick={() => { audioService.playSfx("click"); setSettingsOpen(true); }}>
            <Settings size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
      <SettingsOverlay
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        musicEnabled={soundPreferences.musicEnabled}
        sfxEnabled={soundPreferences.sfxEnabled}
        reducedMotion={soundPreferences.reducedMotion}
        onToggleMusic={() => { audioService.playSfx("click"); toggleMusic(); }}
        onToggleSfx={() => { audioService.playSfx("click"); toggleSfx(); }}
        onToggleReducedMotion={() => { audioService.playSfx("click"); toggleReducedMotion(); }}
        onOpenHowToPlay={() => { setSettingsOpen(false); router.push("/instructions"); }}
        onReturnToMap={() => router.push("/map")}
        onReturnHome={() => router.push("/")}
        onRestartGame={() => { resetProgress(); router.push("/"); }}
      />
    </>
  );
}
