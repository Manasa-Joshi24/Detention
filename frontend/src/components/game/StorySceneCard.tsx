"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, DoorOpen, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { motion } from "motion/react";
import { HauntedButton } from "@/components/ui";
import { STORY_SENTENCE_START_PROGRESS } from "@/data/storyNarration";
import type { StoryNarrationStatus } from "@/hooks/useStoryNarration";
import type { StoryScene } from "@/types";
import styles from "./CinematicStory.module.css";

export interface StorySceneCardProps {
  scene: StoryScene;
  first: boolean;
  last: boolean;
  simple: boolean;
  ready: boolean;
  previousReady: boolean;
  focused: boolean;
  narrationStatus: StoryNarrationStatus;
  narrationMuted: boolean;
  narrationAudioMuted: boolean;
  narrationProgress: number;
  narrationPlaying: boolean;
  narrationComplete: boolean;
  playbackId: number;
  needsPlayButton: boolean;
  onToggleNarrationMute: () => void;
  onReplayNarration: () => void;
  onPlayNarration: () => void;
  onPrevious: () => void;
  onNext: () => void;
}

export function StorySceneCard({
  scene, first, last, simple, ready, previousReady, focused,
  narrationStatus, narrationMuted, narrationAudioMuted, narrationProgress, narrationPlaying,
  narrationComplete, playbackId, needsPlayButton, onToggleNarrationMute, onReplayNarration,
  onPlayNarration, onPrevious, onNext,
}: StorySceneCardProps) {
  const [visibleSentenceCount, setVisibleSentenceCount] = useState(1);
  const previousPlaybackId = useRef(playbackId);
  const heading = useRef<HTMLHeadingElement>(null);
  const sentences = scene.description.split(/(?<=[.!?])\s+/).filter(Boolean);
  const sentenceStarts = STORY_SENTENCE_START_PROGRESS[scene.sceneNumber - 1] ?? [0];
  const activeSentenceIndex = narrationPlaying && !narrationComplete
    ? sentenceStarts.reduce<number>((active, start, index) => narrationProgress >= start ? index : active, 0)
    : -1;
  const targetVisibleCount = narrationComplete
    ? sentences.length
    : Math.max(1, activeSentenceIndex + 1);
  const displayedSentenceCount = Math.max(visibleSentenceCount, targetVisibleCount);

  useEffect(() => {
    if (!focused) return;
    heading.current?.focus({ preventScroll: true });
  }, [focused]);

  useEffect(() => {
    if (previousPlaybackId.current !== playbackId) {
      previousPlaybackId.current = playbackId;
      setVisibleSentenceCount(1);
      return;
    }
    setVisibleSentenceCount((current) => Math.max(current, targetVisibleCount));
  }, [playbackId, targetVisibleCount]);

  return (
    <motion.article
      className={styles.panel}
      initial={simple ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: simple ? 0 : 6 }}
      transition={{ duration: simple ? 0 : 0.24 }}
      aria-labelledby="story-heading"
    >
      <span className={styles.panelOrnament} aria-hidden="true">◆</span>
      <h1 id="story-heading" ref={heading} tabIndex={-1} className="font-display">
        {scene.title}
      </h1>
      <div className={styles.narration}>
        <p className="sr-only">{scene.description}</p>
        <p aria-hidden="true">
          {sentences.map((sentence, index) => (
            <span key={`${scene.id}-sentence-${index}`} className={[
              index >= displayedSentenceCount ? styles.unrevealed : "",
              index === activeSentenceIndex ? styles.narratedSentence : "",
            ].filter(Boolean).join(" ")}>
              {sentence}{index < sentences.length - 1 ? " " : ""}
            </span>
          ))}
        </p>
      </div>
      <div className={styles.audioControls} data-status={narrationStatus} aria-label="Narrator controls">
        <div className={styles.audioControlRow}>
          <span className={styles.narratorLabel}>NARRATOR</span>
          <div className={styles.waveform} data-playing={narrationPlaying} aria-hidden="true">
            {Array.from({ length: 5 }, (_, index) => <i key={index} />)}
          </div>
          <button type="button" className={styles.audioButton}
            aria-label={narrationMuted ? "Unmute narration" : "Mute narration"}
            aria-pressed={narrationMuted} onClick={onToggleNarrationMute}>
            {narrationAudioMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>
          <button type="button" className={styles.audioButton} aria-label="Replay narration" onClick={onReplayNarration}>
            <RotateCcw size={14} />
          </button>
          {needsPlayButton && (
            <button type="button" className={styles.playNarration} onClick={onPlayNarration}>
              <Play size={12} fill="currentColor" /> Play Narration
            </button>
          )}
        </div>
        <div className={styles.audioProgress} role="progressbar" aria-label="Narration progress"
          aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(narrationProgress * 100)}>
          <span style={{ transform: `scaleX(${narrationProgress})` }} />
        </div>
      </div>
      <footer className={styles.actions}>
        {!first && (
          <HauntedButton variant="continue" className={styles.control}
            icon={<ChevronLeft size={16} />} onClick={onPrevious} disabled={!previousReady}>
            Previous
          </HauntedButton>
        )}
        <HauntedButton variant={last ? "continue" : "start"}
          className={`${styles.control} ${styles.next}`} data-enter={last}
          icon={last ? <DoorOpen size={17} /> : <ArrowRight size={16} />}
          onClick={onNext} disabled={!ready}>
          {last ? "Enter School" : "Continue"}
        </HauntedButton>
      </footer>
    </motion.article>
  );
}
