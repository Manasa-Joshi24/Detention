"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { audioService } from "@/services";
import {
  FINAL_ESCAPE_ASSETS,
  RESULTS_BACKGROUND,
  type FinalEscapeAssetKey,
  type FinalEscapeAssetStatus,
} from "./finalEscapeSequence";
import {
  DREAM_VOICE_LINES,
  buildDreamTimeline,
  type DreamBreath,
  type DreamStage,
  type DreamTimeline,
  type DreamVoiceId,
} from "./dreamEndingScript";
import styles from "./DreamRevealCinematic.module.css";

/** Breathing cycle (ms at playbackRate 1) and the rate for each emotional state. */
const BREATH_CYCLE_MS = 3200;
const BREATH_RATE: Record<DreamBreath, number> = {
  still: 0.0001,
  panic: 3.6, // ~0.9 s per breath: frightened panting
  settling: 1.7,
  relieved: 0.8,
  calm: 1.05,
};

/** Change speed while keeping the current phase of the cycle. */
function setBreathRate(animation: Animation, rate: number) {
  if (typeof animation.updatePlaybackRate === "function") animation.updatePlaybackRate(rate);
  else animation.playbackRate = rate;
}

const MOTES = Array.from({ length: 22 }, (_, index) => ({
  left: `${44 + ((index * 29) % 46)}%`,
  top: `${18 + ((index * 41) % 70)}%`,
  size: `${2 + (index % 3)}px`,
  delay: `${-((index * 1.7) % 9).toFixed(1)}s`,
  duration: `${8 + (index % 5) * 1.6}s`,
}));
const SPARKS = Array.from({ length: 16 }, (_, index) => ({
  left: `${8 + ((index * 23) % 50)}%`,
  top: `${30 + ((index * 37) % 62)}%`,
  delay: `${-((index * 0.6) % 4).toFixed(1)}s`,
  duration: `${3.4 + (index % 4) * 0.7}s`,
}));

/**
 * Post-confirmation anime ending: the dream dissolves into the boy's bedroom,
 * he wakes in panic, calms in morning light and speaks, a distant school bell
 * rings, then black, "It was all a dream…", "…or was it?", and the scoreboard.
 * Plays only after the escape is confirmed (completion time is already fixed);
 * it never navigates itself (the escape flow owns the route change).
 */
export function DreamRevealCinematic({ reduced, assets, onComplete }: {
  reduced: boolean;
  assets: FinalEscapeAssetStatus | null;
  onComplete: () => void;
}) {
  const onCompleteRef = useRef(onComplete);
  useEffect(() => { onCompleteRef.current = onComplete; }, [onComplete]);

  const root = useRef<HTMLDivElement>(null);
  const breathAnimations = useRef<Animation[]>([]);
  const [timeline, setTimeline] = useState<DreamTimeline | null>(null);
  const [stage, setStage] = useState<DreamStage>("transition");
  const [breath, setBreath] = useState<DreamBreath>("still");
  const [subtitle, setSubtitle] = useState<{ line: DreamVoiceId; shown: number } | null>(null);

  // One schedule for picture and sound: wait (briefly) for recorded lines, then
  // build the timeline from their real lengths and start both on the same beat.
  useEffect(() => {
    let alive = true;
    const timers: number[] = [];
    let audio: { stop: () => void } | undefined;
    audioService.pauseMusic(); // leave the nightmare ambience behind

    void audioService.prepareDreamVoices().then(voices => {
      if (!alive) return;
      const durations = Object.fromEntries(Object.entries(voices).map(([id, buffer]) => [id, buffer!.duration * 1000]));
      const built = buildDreamTimeline(durations);
      setTimeline(built);
      audio = audioService.playDreamEnding(built, voices);
      for (const beat of built.beats) {
        timers.push(window.setTimeout(() => {
          if (beat.stage) setStage(beat.stage);
          if (beat.breath) setBreath(beat.breath);
          if (beat.subtitle !== undefined) setSubtitle(beat.subtitle);
          if (beat.cue?.kind === "sigh") sigh();
        }, beat.at));
      }
      timers.push(window.setTimeout(() => onCompleteRef.current(), built.total));
    });

    function sigh() {
      if (reduced) return;
      for (const layer of root.current?.querySelectorAll<HTMLElement>("[data-breath-layer='calm']") ?? []) {
        layer.animate?.([
          { transform: "translateY(0) scale(1)" },
          { transform: "translateY(-0.7%) scale(1.012)", offset: 0.3 },
          { transform: "translateY(0.45%) scale(0.996)", offset: 0.75 },
          { transform: "translateY(0) scale(1)" },
        ], { duration: 1900, easing: "ease-in-out", composite: "add" });
      }
    }

    return () => {
      alive = false;
      timers.forEach(window.clearTimeout);
      audio?.stop();
    };
  }, [reduced]);

  // Localized breathing on the masked torso layers (never the whole frame).
  useEffect(() => {
    if (reduced) return;
    const layers = root.current?.querySelectorAll<HTMLElement>("[data-breath-layer]") ?? [];
    const animations: Animation[] = [];
    layers.forEach(layer => {
      if (typeof layer.animate !== "function") return;
      animations.push(layer.animate([
        { transform: "translateY(0) scale(1) rotate(0deg)", easing: "ease-in-out" },
        { transform: "translateY(-0.45%) scale(1.009) rotate(-0.15deg)", offset: 0.42, easing: "ease-in-out" },
        { transform: "translateY(0) scale(1) rotate(0deg)" },
      ], { duration: BREATH_CYCLE_MS, iterations: Infinity }));
    });
    breathAnimations.current = animations;
    animations.forEach(animation => setBreathRate(animation, BREATH_RATE.still));
    return () => {
      animations.forEach(animation => animation.cancel());
      breathAnimations.current = [];
    };
  }, [reduced]);

  // Change breathing speed without restarting the cycle (no visible jump).
  useEffect(() => {
    breathAnimations.current.forEach(animation => setBreathRate(animation, BREATH_RATE[breath]));
  }, [breath]);

  // Missing images fall back to neutral morning tones, never to gate or school art.
  const image = (key: FinalEscapeAssetKey) =>
    assets?.[key] === "missing" ? "none" : `url("${FINAL_ESCAPE_ASSETS[key]}")`;
  const style = {
    "--img-transition": image("dreamTransition"),
    "--img-wake": image("wakeUp"),
    "--img-bedroom": image("bedroom"),
    "--mask-wake": image("wakeBreathMask"),
    "--mask-calm": image("calmBreathMask"),
    "--mask-curtain-l": image("curtainLeftMask"),
    "--mask-curtain-r": image("curtainRightMask"),
    "--img-results": `url("${RESULTS_BACKGROUND}")`,
  } as CSSProperties;

  return (
    <div ref={root} className={styles.dream} style={style} data-testid="dream-reveal"
      data-reduced={reduced} data-stage={stage} data-breath={breath} data-ready={timeline !== null}
      data-duration={timeline?.total}>
      {/* Scene 0 — the dream dissolving into the bedroom. */}
      <div className={`${styles.scene} ${styles.transitionScene}`} aria-hidden="true">
        <div className={`${styles.plate} ${styles.transitionPlate}`} />
        <div className={styles.bloom} />
        <div className={styles.sparks}>
          {SPARKS.map((spark, index) => (
            <i key={index} style={{ left: spark.left, top: spark.top, animationDelay: spark.delay, animationDuration: spark.duration }} />
          ))}
        </div>
      </div>

      {/* Scene 1 — awakening: localized panting on the hoodie and shoulders. */}
      <div className={`${styles.scene} ${styles.wakeScene}`} aria-hidden="true">
        <div className={styles.settle}>
          <div className={`${styles.plate} ${styles.wakePlate}`} />
          <div className={`${styles.plate} ${styles.wakePlate} ${styles.masked} ${styles.wakeBreath}`} data-breath-layer="wake" />
          <div className={`${styles.plate} ${styles.wakePlate} ${styles.soft}`} />
        </div>
        <div className={styles.wakeShade} />
      </div>

      {/* Scene 2 — realization: curtains, sunlight, dust and calmer breathing. */}
      <div className={`${styles.scene} ${styles.calmScene}`} aria-hidden="true">
        <div className={`${styles.plate} ${styles.calmPlate}`} />
        <div className={`${styles.plate} ${styles.calmPlate} ${styles.masked} ${styles.curtainLeft}`} />
        <div className={`${styles.plate} ${styles.calmPlate} ${styles.masked} ${styles.curtainRight}`} />
        <div className={`${styles.plate} ${styles.calmPlate} ${styles.masked} ${styles.calmBreath}`} data-breath-layer="calm" />
        <div className={styles.sunbeam} />
        <div className={styles.sunWarmth} />
        <div className={styles.dust}>
          {MOTES.map((mote, index) => (
            <i key={index} style={{
              left: mote.left, top: mote.top, width: mote.size, height: mote.size,
              animationDelay: mote.delay, animationDuration: mote.duration,
            }} />
          ))}
        </div>
      </div>

      <div className={styles.exposure} aria-hidden="true" />
      <div className={styles.blink} aria-hidden="true" />
      <div className={styles.vignette} aria-hidden="true" />

      <p className={styles.subtitle} data-testid="dream-subtitle" aria-live="polite">
        {subtitle && (
          // One box per line; each phrase fades in as it is spoken.
          <span key={subtitle.line} className={styles.subtitleBox}>
            {DREAM_VOICE_LINES.find(line => line.id === subtitle.line)!.phrases.slice(0, subtitle.shown).map((phrase, index) => (
              <span key={index} className={styles.phrase}>{index > 0 ? " " : ""}{phrase.text}</span>
            ))}
          </span>
        )}
      </p>

      <div className={styles.black} aria-hidden="true" />
      <div className={styles.captions} aria-live="polite">
        <p className={styles.caption} data-testid="dream-caption">
          {(stage === "caption" || stage === "question" || stage === "handoff") && "It was all a dream…"}
        </p>
        <p className={`${styles.caption} ${styles.question}`} data-testid="dream-question">
          {(stage === "question" || stage === "handoff") && "…or was it?"}
        </p>
      </div>
      {/* The scoreboard's first frame, so the route change is a single crossfade. */}
      <div className={styles.handoff} aria-hidden="true" />
    </div>
  );
}
