"use client";

import type { ReactNode } from "react";
import { Home, Pause, Settings, Star, Volume2, VolumeX } from "lucide-react";
import { motion, useMotionValue, animate } from "motion/react";
import { useEffect, useState } from "react";
import { formatScoreDisplay } from "@/utils";
import styles from "./CinematicMap.module.css";

export interface MapHudPresentation {
  reduced: boolean;
  onHome: () => void;
  volumeControls: ReactNode;
}

interface MapHudHeaderProps {
  name: string;
  avatar: ReactNode;
  room: number;
  progress: number;
  score: number;
  reduced: boolean;
  muted: boolean;
  onHome: () => void;
  onMute: () => void;
  onSettings: () => void;
}

export function MapHudHeader({
  name, avatar, room, progress, score, reduced, muted, onHome, onMute, onSettings,
}: MapHudHeaderProps) {
  const counter = useMotionValue(score);
  const [animatedScore, setAnimatedScore] = useState(score);
  useEffect(() => {
    const playback = animate(counter, score, {
      duration: reduced ? 0 : .55,
      onUpdate: value => setAnimatedScore(Math.round(value)),
    });
    return () => playback.stop();
  }, [counter, reduced, score]);

  return <header className={styles.hud}>
    <div className={styles.hudInner}>
      <div className={styles.brand} aria-label="Detention: The Midnight Escape">
        <strong className="font-display">Detention</strong><span>The Midnight Escape</span>
      </div>
      <div className={styles.profile}>
        <span className={styles.avatar}>{avatar}</span>
        <div><strong>{name}</strong><span className={styles.roomChip}>Room {room} of 4</span>
          <small>Eastervale Academy · Midnight Map</small></div>
      </div>
      <button className={styles.hudButton} data-home type="button" onClick={onHome} aria-label="Return to Home">
        <Home size={17} /><span>Home</span>
      </button>
      <div className={styles.progress} role="progressbar" aria-label="Escape progress"
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
        <span>Escape progress <b>{progress}%</b></span>
        <div><motion.i initial={false} animate={{ scaleX: progress / 100 }} transition={{ duration: reduced ? 0 : .55 }} /></div>
      </div>
      <div className={styles.score} aria-live="polite" aria-label={`Total confirmed score ${score} out of 400`}>
        <Star size={19} aria-hidden="true" /><span aria-hidden="true">{formatScoreDisplay(animatedScore)}</span>
      </div>
      <div className={styles.hudControls}>
        <button className={`${styles.hudButton} ${styles.mobileHome}`} type="button" aria-label="Return to Home" onClick={onHome}><Home size={17} /></button>
        <button className={styles.hudButton} type="button" aria-label="Toggle background music" aria-pressed={!muted} onClick={onMute}>
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
        <button className={styles.hudButton} type="button" aria-label="Settings" onClick={onSettings}><Settings size={18} /></button>
        <button className={styles.hudButton} type="button" aria-label="Pause game" onClick={onSettings}><Pause size={18} /></button>
      </div>
    </div>
  </header>;
}
