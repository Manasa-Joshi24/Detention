"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FastForward } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { HauntedButton } from "@/components/ui";
import { STORY_SCENES } from "@/data";
import { STORY_NARRATION_TRACKS, useStoryNarration } from "@/hooks/useStoryNarration";
import { audioService } from "@/services";
import type { StorySceneAudioController } from "@/services/storyAudio";
import { useGameStore } from "@/stores";
import { CinematicStoryScene, CinematicStoryTransition, STORY_TRANSITION_MS, type StoryTransition } from "./CinematicStoryScene";
import { StoryProgressIndicator } from "./StoryProgressIndicator";
import { StorySceneCard } from "./StorySceneCard";
import styles from "./CinematicStory.module.css";

export function CinematicIntroduction() {
  const router = useRouter();
  const completeIntroduction = useGameStore((state) => state.completeIntroduction);
  const preferences = useGameStore((state) => state.soundPreferences);
  const osReducedMotion = useReducedMotion();
  const [lowPerformance] = useState(() => {
    if (typeof navigator === "undefined") return false;
    const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
    return (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4) ||
      (memory !== undefined && memory <= 4);
  });
  const reduced = Boolean(osReducedMotion || preferences.reducedMotion);
  const simple = reduced || lowPerformance;
  const [sceneIndex, setSceneIndex] = useState(0);
  const [visitId, setVisitId] = useState(0);
  const [ready, setReady] = useState<boolean[]>([]);
  const [transition, setTransition] = useState<StoryTransition | null>(null);
  const [outgoing, setOutgoing] = useState<number | null>(null);
  const locked = useRef(false);
  const timers = useRef(new Set<number>());
  const last = sceneIndex === STORY_SCENES.length - 1;
  const leaving = transition === "exit" || transition === "skip";
  const sceneReady = Boolean(ready[sceneIndex]);
  const narration = useStoryNarration({
    sceneIndex,
    sceneReady,
    transitioning: transition !== null,
    visitId,
    soundEnabled: preferences.musicEnabled || preferences.sfxEnabled,
  });
  const storyMusic = useRef<StorySceneAudioController | null>(null);

  useEffect(() => {
    router.prefetch("/map");
    const pending = timers.current;
    return () => pending.forEach(timer => window.clearTimeout(timer));
  }, [router]);

  useEffect(() => {
    if (!sceneReady) return;
    const music = audioService.playStoryScene(sceneIndex, false, {
      includeEffects: false,
      includeAir: false,
    });
    storyMusic.current = music ?? null;
    return () => {
      if (storyMusic.current === music) storyMusic.current = null;
      music?.();
    };
  }, [sceneIndex, sceneReady, preferences.musicEnabled]);

  useEffect(() => {
    const ducked = narration.isPlaying && !narration.audioMuted;
    storyMusic.current?.setMusicLevel(ducked ? 0.08 : 1, 0.45);
  }, [narration.isPlaying, narration.audioMuted, sceneIndex, sceneReady, preferences.musicEnabled]);

  function markReady(index: number) {
    setReady(previous => {
      if (previous[index]) return previous;
      const next = [...previous];
      next[index] = true;
      return next;
    });
  }

  function schedule(action: () => void, delay: number) {
    const timer = window.setTimeout(() => {
      timers.current.delete(timer);
      action();
    }, delay);
    timers.current.add(timer);
  }

  function navigate(index: number, advance = false) {
    if (locked.current || index === sceneIndex || !ready[index]) return;
    locked.current = true;
    const narratorWasAudible = narration.isPlaying && !narration.audioMuted;
    narration.stopAndReset(180);
    if (!narratorWasAudible) audioService.playSfx("click");
    const kind = !simple && advance && index === 2 ? "sleep"
      : !simple && advance && index === 3 ? "message" : "crossfade";
    setTransition(kind);
    setOutgoing(sceneIndex);
    function showScene() {
      setVisitId(current => current + 1);
      setSceneIndex(index);
    }
    if (kind === "sleep") schedule(showScene, 850);
    else showScene();

    schedule(() => {
      setOutgoing(null);
      setTransition(null);
      locked.current = false;
    }, simple ? 240 : STORY_TRANSITION_MS[kind]);
  }

  function finish(skip: boolean) {
    if (locked.current) return;
    locked.current = true;
    const narratorWasAudible = narration.isPlaying && !narration.audioMuted;
    narration.stopAndReset(skip ? 0 : 180);
    if (!narratorWasAudible) audioService.playSfx("click");
    const kind = skip ? "skip" : "exit";
    setTransition(kind);
    schedule(() => {
      audioService.prepareMapAudio();
      completeIntroduction();
      router.push("/map");
    }, simple ? 100 : STORY_TRANSITION_MS[kind]);
  }

  return (
    <section className={styles.stage} data-simple={simple} data-reduced={reduced} data-transition={transition}
      onPointerDownCapture={() => audioService.resumeStoryAudio()}
      onKeyDownCapture={() => audioService.resumeStoryAudio()}
      aria-label="Story introduction">
      {STORY_NARRATION_TRACKS.map((source) => (
        <link key={source} rel="preload" as="audio" href={source} type="audio/mpeg" crossOrigin="anonymous" />
      ))}
      <div className={styles.art}>
        {STORY_SCENES.map((scene, index) => (
          <CinematicStoryScene key={scene.id} scene={scene} index={index} active={sceneIndex === index}
            outgoing={outgoing === index} transition={transition} simple={simple} onReady={markReady} />
        ))}
      </div>
      <motion.header className={styles.header} animate={{ opacity: leaving ? 0 : 1 }}
        transition={{ duration: simple ? 0 : 0.25 }} inert={leaving}>
        <StoryProgressIndicator scenes={STORY_SCENES} currentIndex={sceneIndex}
          simple={simple} locked={transition !== null} ready={ready} onSelectScene={navigate} />
        <HauntedButton variant="howto" className={`${styles.control} ${styles.skip}`}
          aria-label="Skip Introduction" icon={<FastForward size={16} />}
          onClick={() => finish(true)} disabled={transition !== null}>
          <span className={styles.skipShort}>Skip</span>
          <span className={styles.skipLong}>Skip Introduction</span>
        </HauntedButton>
      </motion.header>
      <main className={styles.narrationArea} inert={transition !== null}>
        <AnimatePresence mode="wait">
          {!leaving && (
            <StorySceneCard key={STORY_SCENES[sceneIndex].id} scene={STORY_SCENES[sceneIndex]}
              first={sceneIndex === 0} last={last} simple={simple} focused={!transition}
              ready={last || Boolean(ready[sceneIndex + 1])} previousReady={Boolean(ready[sceneIndex - 1])}
              narrationStatus={narration.status} narrationMuted={narration.muted}
              narrationAudioMuted={narration.audioMuted} narrationProgress={narration.progress}
              narrationPlaying={narration.isPlaying && !narration.audioMuted}
              narrationComplete={narration.textComplete} playbackId={narration.playbackId}
              needsPlayButton={narration.needsPlayButton}
              onToggleNarrationMute={narration.toggleMute} onReplayNarration={narration.replay}
              onPlayNarration={narration.playNarration}
              onPrevious={() => navigate(sceneIndex - 1)}
              onNext={() => last ? finish(false) : navigate(sceneIndex + 1, true)} />
          )}
        </AnimatePresence>
      </main>
      {transition && <CinematicStoryTransition key={transition} kind={transition} simple={simple} />}
    </section>
  );
}
