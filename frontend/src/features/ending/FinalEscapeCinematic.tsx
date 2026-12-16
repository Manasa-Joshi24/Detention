"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { SkipForward } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { audioService } from "@/services";
import { useGameStore } from "@/stores";
import { IronGateLeaf } from "./IronGateLeaf";
import { DreamRevealCinematic } from "./DreamRevealCinematic";
import {
  FINAL_ESCAPE_ASSETS,
  FINAL_ESCAPE_CUES,
  cameraDolly,
  gateLeafAngle,
  getFinalEscapeDuration,
  preloadFinalEscapeAssets,
  type EscapeFlowPhase,
  type FinalEscapeAssetStatus,
} from "./finalEscapeSequence";
import styles from "./FinalEscapeCinematic.module.css";

/** Vanishing point of the clean plate (fraction of plate width / height). */
const EYE = { x: 0.515, y: 0.62 };
const PLATE_ASPECT = 9 / 16;
const SAMPLES = 60;

type Track = "world" | "near" | "fogNear" | "leafL" | "leafR" | "shadowL" | "shadowR"
  | "rimL" | "rimR" | "bolt" | "glint" | "sun" | "rays" | "exposure";

const decodeImage = (src: string) => new Promise<void>((resolve, reject) => {
  const image = new window.Image();
  image.decoding = "async";
  image.onload = () => { (image.decode?.() ?? Promise.resolve()).then(resolve, resolve); };
  image.onerror = () => reject(new Error(`Missing cinematic asset: ${src}`));
  image.src = src;
});

/** Shared lazy preload so the idle scene and a replay never decode twice. */
let preloadPromise: Promise<FinalEscapeAssetStatus> | null = null;
function preloadOnce() {
  preloadPromise ??= preloadFinalEscapeAssets(decodeImage).then(status => {
    if (Object.values(status).some(state => state !== "ready")) preloadPromise = null; // retry on next mount
    return status;
  });
  return preloadPromise;
}

const sample = (fn: (t: number) => Keyframe): Keyframe[] =>
  Array.from({ length: SAMPLES + 1 }, (_, i) => {
    const t = (i / SAMPLES) * 5;
    return { ...fn(t), offset: i / SAMPLES };
  });

/** Opacity envelope through (time, value) points with linear interpolation. */
const envelope = (points: readonly (readonly [number, number])[]) => (t: number) => {
  if (t <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i += 1) {
    const [t1, v1] = points[i];
    if (t <= t1) {
      const [t0, v0] = points[i - 1];
      const u = (t - t0) / (t1 - t0);
      return v0 + (v1 - v0) * (u * u * (3 - 2 * u));
    }
  }
  return points[points.length - 1][1];
};

function buildTracks(F: number): Partial<Record<Track, Keyframe[]>> {
  const P = F / 2;
  const leafW = 0.2015 * F;
  const opacity = (pts: readonly (readonly [number, number])[]) => { const e = envelope(pts); return sample(t => ({ opacity: e(t) })); };
  return {
    world: [
      ...sample(t => ({ transform: `translateZ(${(-P + cameraDolly(t) * P).toFixed(2)}px)` })),
    ],
    near: opacity([[0, 1], [3.05, 1], [3.35, 0]]),
    fogNear: opacity([[0, 0.75], [2.4, 0.75], [2.85, 0]]),
    leafL: sample(t => ({ transform: `translateZ(2px) rotateY(${gateLeafAngle(t).toFixed(3)}deg)` })),
    leafR: sample(t => ({ transform: `translateZ(2px) rotateY(${(-gateLeafAngle(t, 0.06)).toFixed(3)}deg)` })),
    shadowL: sample(t => {
      const a = (gateLeafAngle(t) * Math.PI) / 180;
      return { transform: `rotateX(-90deg) scale(${Math.max(0.03, Math.cos(a)).toFixed(4)}, 1.35)`, opacity: Math.max(0, Math.cos(a)) * 0.55 };
    }),
    shadowR: sample(t => {
      const a = (gateLeafAngle(t, 0.06) * Math.PI) / 180;
      return { transform: `rotateX(-90deg) scale(${Math.max(0.03, Math.cos(a)).toFixed(4)}, 1.35)`, opacity: Math.max(0, Math.cos(a)) * 0.55 };
    }),
    rimL: opacity([[0, 0.28], [1.3, 0.3], [2.4, 0.72], [3.4, 0.6]]),
    rimR: opacity([[0, 0.28], [1.36, 0.3], [2.46, 0.72], [3.4, 0.6]]),
    bolt: sample(t => ({ transform: `translateX(${(0.17 * leafW * easeBolt(t)).toFixed(2)}px)` })),
    glint: opacity([[0, 0], [0.86, 0], [1.02, 0.85], [1.3, 0]]),
    sun: opacity([[0, 0.55], [1.3, 0.6], [2.3, 0.92], [3.4, 0.95], [4.4, 1]]),
    rays: opacity([[0, 0.08], [1.3, 0.1], [2.3, 0.24], [2.9, 0.2], [3.4, 0.06]]),
    // Past the gate: sunlight slowly overexposes into a neutral warm hold (no look back).
    exposure: opacity([[0, 0], [3.0, 0], [3.7, 0.38], [4.5, 0.9], [5, 0.97]]),
  };
}

function easeBolt(t: number) {
  const u = Math.min(1, Math.max(0, (t - 0.82) / 0.36));
  return u * u * (3 - 2 * u);
}

export interface FinalEscapeCinematicProps {
  /** Ending phase from the escape flow; idle = closed-gate backdrop. */
  phase: EscapeFlowPhase;
  preview?: boolean;
  /** The gate shot reached its end. */
  onGateComplete: () => void;
  /** The dream narrative reached its end. */
  onDreamComplete: () => void;
  onSkip: () => void;
}

const GATE_PHASES: readonly EscapeFlowPhase[] = ["gate", "holding", "dream", "finished"];

export function FinalEscapeCinematic({ phase, onGateComplete, onDreamComplete, onSkip, preview = false }: FinalEscapeCinematicProps) {
  const playing = phase !== "idle" && phase !== "confirming";
  const gateActive = GATE_PHASES.includes(phase);
  const reducedBySystem = useReducedMotion();
  const reducedByPreference = useGameStore(state => state.soundPreferences.reducedMotion);
  const reduced = Boolean(reducedBySystem || reducedByPreference);

  const root = useRef<HTMLDivElement>(null);
  const skip = useRef<HTMLButtonElement>(null);
  const callbacks = useRef({ onGateComplete, onDreamComplete });
  const [assets, setAssets] = useState<FinalEscapeAssetStatus | null>(null);
  const [frame, setFrame] = useState<{ F: number; ox: number; oy: number } | null>(null);

  useEffect(() => { callbacks.current = { onGateComplete, onDreamComplete }; }, [onGateComplete, onDreamComplete]);
  const gateDone = useCallback(() => callbacks.current.onGateComplete(), []);
  const dreamDone = useCallback(() => callbacks.current.onDreamComplete(), []);

  useEffect(() => {
    let alive = true;
    void preloadOnce().then(status => { if (alive) setAssets(status); });
    if (!preview) void audioService.prepareDreamVoices(); // warm recorded dream lines, if any
    return () => { alive = false; };
  }, [preview]);

  useLayoutEffect(() => {
    const node = root.current;
    if (!node) return;
    const measure = () => {
      const { clientWidth: width, clientHeight: height } = node;
      const F = Math.max(width, height / PLATE_ASPECT, 1);
      setFrame({ F, ox: (EYE.x - 0.5) * F, oy: (EYE.y - 0.5) * F * PLATE_ASPECT });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const ready = gateActive && assets !== null && frame !== null;
  const F = frame?.F ?? 0;

  // Playback: compositor-driven Web Animations, timed sound cues, single completion.
  useEffect(() => {
    if (!ready) return;
    const duration = getFinalEscapeDuration(reduced);
    const animations: Animation[] = [];
    const timers: number[] = [];
    const node = root.current;

    if (!reduced) {
      const built = buildTracks(F);
      for (const [key, keyframes] of Object.entries(built) as [Track, Keyframe[]][]) {
        const el = node?.querySelector<HTMLElement>(`[data-track="${key}"]`);
        if (el && typeof el.animate === "function") {
          animations.push(el.animate(keyframes, { duration, easing: "linear", fill: "forwards" }));
        }
      }
      for (const { at, cue } of FINAL_ESCAPE_CUES) timers.push(window.setTimeout(() => audioService.playSfx(cue), at));
    } else {
      audioService.playSfx("unlock");
      timers.push(window.setTimeout(() => audioService.playSfx("libraryDoor"), 120));
    }
    timers.push(window.setTimeout(gateDone, duration));
    if (node) node.dataset.started = "true";
    return () => {
      timers.forEach(window.clearTimeout);
      animations.forEach(a => a.cancel());
      if (node) delete node.dataset.started;
    };
    // F is read once per playback so a resize mid-shot never restarts it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, reduced, gateDone]);

  useEffect(() => {
    if (playing) skip.current?.focus({ preventScroll: true });
  }, [playing]);

  const bind = (key: Track) => ({ "data-track": key });
  const states = assets ? Object.values(assets) : [];
  const assetState = assets === null ? "loading"
    : states.includes("missing") ? "fallback"
    : states.every(state => state === "ready") ? "ready" : "slow";
  const style = {
    "--F": `${F}px`,
    "--P": `${F / 2}px`,
    "--ox": `${frame?.ox ?? 0}px`,
    "--oy": `${frame?.oy ?? 0}px`,
    "--plate": assets?.plate === "missing" ? "none" : `url("${FINAL_ESCAPE_ASSETS.plate}")`,
  } as CSSProperties;

  return (
    <div ref={root} className={styles.root} style={style}
      data-testid={preview ? undefined : "final-escape-cinematic"}
      data-phase={playing ? (reduced ? "reduced" : "playing") : "idle"}
      data-flow={phase}
      data-reduced={reduced}
      data-assets={assetState}
      role={playing ? "dialog" : undefined}
      aria-modal={playing ? true : undefined}
      aria-label={playing ? "Opening the school gate" : undefined}
      aria-hidden={playing ? undefined : true}>
      <div className={styles.viewport} aria-hidden="true">
        {frame && (
          <div className={styles.rig}>
            <div {...bind("world")} className={styles.world}>
              <div className={styles.far}>
                <div className={styles.farPlate} />
                <div className={`${styles.farExt} ${styles.farExtL}`}><div /></div>
                <div className={`${styles.farExt} ${styles.farExtR}`}><div /></div>
                <div {...bind("sun")} className={styles.sun} />
                <div {...bind("rays")} className={styles.rays} />
              </div>
              <div className={`${styles.fog} ${styles.fogFar}`} />
              <div className={`${styles.fog} ${styles.fogMid}`} />
              <div {...bind("shadowL")} className={`${styles.shadow} ${styles.shadowL}`}><IronGateLeaf tone="shadow" /></div>
              <div {...bind("shadowR")} className={`${styles.shadow} ${styles.shadowR}`}><IronGateLeaf tone="shadow" mirrored /></div>
              <div {...bind("leafL")} className={`${styles.leaf} ${styles.leafL}`}>
                <IronGateLeaf />
                <div {...bind("rimL")} className={styles.rim}><IronGateLeaf tone="rim" /></div>
                <span className={styles.edge} />
              </div>
              <div {...bind("leafR")} className={`${styles.leaf} ${styles.leafR}`}>
                <IronGateLeaf mirrored />
                <div {...bind("rimR")} className={styles.rim}><IronGateLeaf tone="rim" mirrored /></div>
                <span className={styles.edge} />
                <span {...bind("bolt")} className={styles.bolt} />
                <span {...bind("glint")} className={styles.glint} />
              </div>
              <div {...bind("near")} className={styles.near} />
              <div className={styles.lamps}><span /><span /></div>
              <div {...bind("fogNear")} className={`${styles.fog} ${styles.fogNear}`} />
            </div>
          </div>
        )}
      </div>
      <div className={styles.grade} aria-hidden="true" />
      <div className={styles.leaves} aria-hidden="true">
        {Array.from({ length: 7 }, (_, i) => <span key={i} />)}
      </div>
      <div {...bind("exposure")} className={styles.exposure} aria-hidden="true" />
      {(phase === "dream" || phase === "finished") && (
        <DreamRevealCinematic reduced={reduced} assets={assets} onComplete={dreamDone} />
      )}
      {playing && (
        <>
          <p className={styles.status} role="status" aria-live="polite">
            {phase === "holding" ? "Confirming your escape…" : assets === null ? "Preparing the gate…" : ""}
          </p>
          <button ref={skip} type="button" className={styles.skip} data-testid="skip-final-escape"
            onClick={onSkip} disabled={phase === "finished"}>
            <SkipForward size={18} /> Skip cinematic
          </button>
        </>
      )}
    </div>
  );
}
