"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, SkipForward } from "lucide-react";
import { FinalEscapeCinematic } from "@/features/ending/FinalEscapeCinematic";
import { audioService } from "@/services";
import styles from "./LabPassage.module.css";

const duration = 5600;
const cues = [
  [0, "unlock"], [650, "libraryDoor"], [1510, "step"], [2110, "step"],
  [2710, "step"], [3310, "step"], [3940, "step"], [4570, "step"],
] as const;
const particles = Array.from({ length: 24 }, (_, index) => ({
  left: `${55 + (index * 43) % 43}%`,
  top: `${30 + (index * 17) % 35}%`,
  width: `${1 + index % 3}px`,
  animationDelay: `${-(index % 8) * .43}s`,
  animationDuration: `${2.6 + (index % 5) * .5}s`,
}));
const noop = () => {};

export function LabPassageOverlay({ reduced, onFinish }: {
  reduced: boolean;
  onFinish: () => void;
}) {
  const [paused, setPaused] = useState(false);
  const [finished, setFinished] = useState(false);
  const skip = useRef<HTMLButtonElement>(null);
  const pause = useRef<HTMLButtonElement>(null);
  const clock = useRef<HTMLDivElement>(null);
  const nextCue = useRef(0);

  useEffect(() => { skip.current?.focus({ preventScroll: true }); }, []);

  useEffect(() => {
    if (paused || finished) return;
    const timeline = clock.current?.getAnimations()[0];
    const score = reduced ? undefined : audioService.playStoryScene(0, false, {
      includeEffects: false,
      initialMusicLevel: 0,
    });
    let frameId: number;
    let fading = false;

    const advance = () => {
      const time = Number(timeline?.currentTime ?? duration);
      const limit = reduced ? 700 : duration;
      while (nextCue.current < (reduced ? 2 : cues.length)) {
        const [at, cue] = cues[nextCue.current];
        if (time < (reduced && cue === "libraryDoor" ? 120 : at)) break;
        audioService.playSfx(cue);
        nextCue.current += 1;
      }
      if (time >= 4750 && !fading) {
        fading = true;
        score?.setMusicLevel(0, .8);
      }
      if (time >= limit) {
        setFinished(true);
        onFinish();
      } else {
        frameId = window.requestAnimationFrame(advance);
      }
    };

    if (Number(timeline?.currentTime ?? 0) < 4750) score?.setMusicLevel(.9, .85);
    frameId = window.requestAnimationFrame(advance);
    return () => {
      window.cancelAnimationFrame(frameId);
      score?.();
    };
  }, [finished, onFinish, paused, reduced]);

  return (
    <div className={styles.overlay} data-paused={paused} data-reduced={reduced} data-finished={finished}
      role="dialog" aria-modal="true" aria-label="Leaving the laboratory"
      onKeyDown={event => {
        if (event.key === "Escape") {
          event.stopPropagation();
          setPaused(value => !value);
        }
        if (event.key === "Tab" && !finished) {
          event.preventDefault();
          (document.activeElement === skip.current ? pause : skip).current?.focus();
        }
      }}>
      <div className={styles.destination} aria-hidden="true">
        <FinalEscapeCinematic preview phase="idle" onGateComplete={noop} onDreamComplete={noop} onSkip={noop} />
      </div>
      <div ref={clock} className={styles.camera} aria-hidden="true">
        <div className={styles.room} />
        <div className={styles.spill}>
          <div className={styles.beams} />
          <div className={styles.reflection} />
          <div className={styles.fog} />
          {particles.map((style, index) => <i className={styles.particle} key={index} style={style} />)}
        </div>
        <div className={styles.leftLeaf}><div /></div>
        <div className={styles.rightLeaf}><div /></div>
        <div className={styles.bloom} />
      </div>
      {!finished && <div className={styles.controls}>
        <button ref={pause} type="button" onClick={() => setPaused(value => !value)}>
          {paused ? <Play size={18} /> : <Pause size={18} />} {paused ? "Resume cinematic" : "Pause cinematic"}
        </button>
        <button ref={skip} type="button" onClick={() => { setFinished(true); onFinish(); }}>
          <SkipForward size={18} /> Skip cinematic
        </button>
      </div>}
    </div>
  );
}
