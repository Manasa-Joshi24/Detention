"use client";

import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from "react";
import { getDoorTransitionConfig, layer } from "@/data/doorTransitions";
import { audioService } from "@/services";
import type { AudioCue } from "@/services/audio";
import styles from "./ClassroomExit.module.css";

const passage = getDoorTransitionConfig(1, 2)!;
const door = layer(passage, 0);
const key = layer(passage, "key");
const artwork = {
  "--door-art": `url("${door}")`,
  "--key-art": `url("${key}")`,
  "--library-art": `url("${passage.destination}")`,
} as CSSProperties;
const unlockAt = 3.38;
const end = 6.15;
const cues: readonly [number, AudioCue][] = [
  [.23, "step"], [.72, "step"], [2.13, "key"], [2.66, "rotate"], [2.96, "rotate"],
  [3.39, "stamp"], [3.66, "libraryDoor"], [4.79, "step"], [5.2, "step"], [5.63, "step"],
];

export function preloadClassroomExit() {
  for (const src of [door, key, passage.destination]) {
    const image = new window.Image();
    image.src = src;
    void image.decode().catch(() => undefined);
  }
}

function ease(t: number, from: number, to: number) {
  const x = Math.max(0, Math.min(1, (t - from) / (to - from)));
  return x * x * (3 - 2 * x);
}

export function ClassroomExit({ approved, reduced, error, onUnlock, onRetry, onComplete }: {
  approved: boolean;
  reduced: boolean;
  error: string | null;
  onUnlock: () => void;
  onRetry: () => void;
  onComplete: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const attemptedUnlock = useRef(false);
  const [waiting, setWaiting] = useState(false);
  const canEnter = useEffectEvent(() => approved);
  const unlock = useEffectEvent(onUnlock);
  const finish = useEffectEvent(onComplete);

  useEffect(() => {
    const stage = root.current;
    if (!stage) return;
    stage.focus({ preventScroll: true });
    let frame = 0;
    let previous: number | null = null;
    let time = 0;
    let nextCue = 0;
    let holding = false;
    const set = (name: string, value: string | number) => stage.style.setProperty(name, String(value));

    function draw(now: number) {
      const step = previous === null || document.hidden ? 0 : Math.min(64, now - previous) / 1000;
      previous = now;
      const authorized = canEnter();
      const limit = reduced ? (authorized ? .26 : 0) : (authorized ? end : unlockAt);
      time = Math.min(limit, time + step);
      const locked = !authorized && time >= limit;
      if (locked && !attemptedUnlock.current) {
        attemptedUnlock.current = true;
        unlock();
      }
      if (holding !== locked) {
        holding = locked;
        setWaiting(locked);
      }

      if (reduced) {
        set("--scene-opacity", 1 - ease(time, 0, .26));
      } else {
        const approach = ease(time, 0, 1.16);
        const inspect = ease(time, .72, 1.94);
        const open = ease(time, 3.65, 4.92);
        const walk = ease(time, 4.43, end);
        const zoom = 1 + approach * 1.45 + inspect * 4.55 - open * 1.12 + walk * 7.8;
        const targetX = Math.min(50 + (40.8 * approach) - 1.1 * inspect + 2.85 * walk, 100 - 50 / zoom);
        const targetY = 50 + 6.4 * approach - 1.4 * open + .3 * walk;
        const align = ease(time, 1.82, 2.46);
        const insert = ease(time, 2.46, 2.72);
        const turn = ease(time, 2.78, 3.29);
        const handle = ease(time, 3.39, 3.68) * (1 - ease(time, 4.05, 4.65));

        set("--zoom", zoom);
        set("--camera-x", `${(50 - targetX) * zoom}%`);
        set("--camera-y", `${(50 - targetY) * zoom}%`);
        set("--detail", ease(time, .54, 1.25));
        const withdraw = ease(time, 3.42, 3.65);
        set("--key-opacity", ease(time, 1.82, 2.15) * (1 - ease(time, 3.56, 3.72)));
        set("--key-x", `${(1 - align) * 148 - insert * 21 + 42 * withdraw}%`);
        set("--key-y", `${(1 - align) * 56}%`);
        set("--key-angle", `${(1 - align) * 19}deg`);
        set("--key-turn", `${turn * 73}deg`);
        set("--handle", handle);
        set("--latch", ease(time, 3.43, 3.67));
        set("--swing", `${-96 * open}deg`);
        set("--light", open * (1 - walk));
        set("--scene-opacity", 1 - ease(time, 5.78, end));
        set("--library-scale", 1.18 - walk * .18);
        while (nextCue < cues.length && cues[nextCue][0] <= time) audioService.playSfx(cues[nextCue++][1]);
      }

      if (authorized && time >= limit) finish();
      else frame = requestAnimationFrame(draw);
    }

    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [reduced]);

  return (
    <div className={styles.exit} style={artwork} ref={root} tabIndex={-1} role="region" aria-label="Classroom exit sequence">
      <div className={styles.library} aria-hidden="true" />
      {!reduced && <div className={styles.fog} aria-hidden="true" />}
      <div className={styles.world} data-reduced={reduced} aria-hidden="true">
        <div className={styles.room} />
        {!reduced && <div className={styles.doorway}>
          <div className={styles.threshold} />
          <div className={styles.leaf}>
            <div className={styles.handlePatch} />
            <div className={styles.handle} />
            <div className={styles.latch} />
            <div className={styles.keyMask}>
              <div className={styles.keyTravel}>
                <div className={styles.keyRoll} />
              </div>
            </div>
          </div>
        </div>}
      </div>
      {waiting && <div className={styles.status}>
        <p role="status">{error ?? "Confirming your escape…"}</p>
        {error && <button type="button" onClick={onRetry}>Retry completion</button>}
      </div>}
    </div>
  );
}
