"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, DoorOpen } from "lucide-react";
import { motion } from "motion/react";
import { HauntedButton } from "@/components/ui";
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
  onPrevious: () => void;
  onNext: () => void;
}

export function StorySceneCard({
  scene, first, last, simple, ready, previousReady, focused, onPrevious, onNext,
}: StorySceneCardProps) {
  const [visibleCount, setVisibleCount] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const textLength = scene.description.length;
  const revealed = simple || visibleCount >= textLength;

  useEffect(() => {
    if (!focused) return;
    heading.current?.focus({ preventScroll: true });
  }, [focused]);

  useEffect(() => {
    if (revealed || !focused) return;

    const startedAt = performance.now();
    const interval = window.setInterval(() => {
      const count = Math.floor((performance.now() - startedAt) / 15);
      setVisibleCount(Math.min(count, textLength));
    }, 30);
    return () => window.clearInterval(interval);
  }, [focused, revealed, textLength]);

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
          {revealed ? scene.description : (
            <>{scene.description.slice(0, visibleCount)}<span className={styles.unrevealed}>{scene.description.slice(visibleCount)}</span></>
          )}
        </p>
        {!revealed && (
          <button type="button" className={styles.reveal} aria-label="Reveal full narration"
            onClick={() => {
              setVisibleCount(textLength);
              heading.current?.focus({ preventScroll: true });
            }} />
        )}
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
