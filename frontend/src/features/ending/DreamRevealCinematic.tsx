"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { audioService } from "@/services";
import {
  DREAM_REVEAL_TIMELINE,
  FINAL_ESCAPE_ASSETS,
  getDreamRevealDuration,
  type FinalEscapeAssetKey,
  type FinalEscapeAssetStatus,
} from "./finalEscapeSequence";
import styles from "./DreamRevealCinematic.module.css";

/**
 * Post-confirmation narrative: sunlight dissolves into a bedroom, the student
 * wakes with a start, the room calms in morning light, the caption appears and
 * the shot settles on the results background. Plays only after the escape is
 * confirmed; it never navigates itself (the escape flow owns the route change).
 */
export function DreamRevealCinematic({ reduced, assets, onComplete }: {
  reduced: boolean;
  assets: FinalEscapeAssetStatus | null;
  onComplete: () => void;
}) {
  const onCompleteRef = useRef(onComplete);
  useEffect(() => { onCompleteRef.current = onComplete; }, [onComplete]);

  useEffect(() => {
    const timers: number[] = [];
    audioService.pauseMusic(); // leave the nightmare ambience behind
    if (!reduced) {
      // Existing soft chime on waking; no breathing/bedroom audio asset exists yet.
      timers.push(window.setTimeout(() => audioService.playSfx("illuminate"), DREAM_REVEAL_TIMELINE.wakeUp[0]));
    }
    timers.push(window.setTimeout(() => onCompleteRef.current(), getDreamRevealDuration(reduced)));
    return () => timers.forEach(window.clearTimeout);
  }, [reduced]);

  // Missing images fall back to neutral morning tones, never to gate or school art.
  const image = (key: FinalEscapeAssetKey) =>
    assets?.[key] === "missing" ? "none" : `url("${FINAL_ESCAPE_ASSETS[key]}")`;
  const style = {
    "--dream-duration": `${getDreamRevealDuration(reduced)}ms`,
    "--img-transition": image("dreamTransition"),
    "--img-wake": image("wakeUp"),
    "--img-bedroom": image("bedroom"),
    "--img-results": image("resultsBackground"),
  } as CSSProperties;

  return (
    <div className={styles.dream} style={style} data-testid="dream-reveal" data-reduced={reduced}>
      <div className={`${styles.shot} ${styles.transition}`} aria-hidden="true" />
      <div className={`${styles.shot} ${styles.wake}`} aria-hidden="true">
        <div className={styles.soft} />
      </div>
      <div className={`${styles.shot} ${styles.bedroom}`} aria-hidden="true">
        <div className={styles.soft} />
      </div>
      <div className={styles.light} aria-hidden="true" />
      <div className={styles.exposure} aria-hidden="true" />
      <div className={styles.blink} aria-hidden="true" />
      <p className={styles.caption} data-testid="dream-caption" aria-live="polite">It was all a dream…</p>
      <div className={styles.veil} aria-hidden="true" />
      <div className={styles.results} aria-hidden="true" />
    </div>
  );
}
