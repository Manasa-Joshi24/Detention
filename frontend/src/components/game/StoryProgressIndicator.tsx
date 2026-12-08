"use client";

import { AnimatePresence, motion } from "motion/react";
import { Clock3 } from "lucide-react";
import { STORY_CHAPTERS } from "@/data/storyCinematics";
import type { StoryScene } from "@/types";
import styles from "./CinematicStory.module.css";

export interface StoryProgressIndicatorProps {
  scenes: readonly StoryScene[];
  currentIndex: number;
  simple: boolean;
  locked: boolean;
  ready: readonly boolean[];
  onSelectScene: (index: number) => void;
}

export function StoryProgressIndicator({
  scenes, currentIndex, simple, locked, ready, onSelectScene,
}: StoryProgressIndicatorProps) {
  return (
    <div className={styles.progress}>
      <div className={styles.clock} role="status" aria-atomic="true">
        <Clock3 size={15} aria-hidden="true" />
        <span className={styles.time}>
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span key={currentIndex}
              initial={simple ? false : { opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: simple ? 0 : -5 }}
              transition={{ duration: simple ? 0 : 0.24 }}>
              {scenes[currentIndex].timeLabel}
            </motion.span>
          </AnimatePresence>
        </span>
        <span className={styles.count} aria-label={`Scene ${currentIndex + 1} of ${scenes.length}`}>
          {currentIndex + 1} / {scenes.length}
        </span>
      </div>
      <nav className={styles.markers} aria-label="Story scenes">
        {scenes.map((scene, index) => (
          <button key={scene.id} type="button"
            aria-current={index === currentIndex ? "step" : undefined}
            aria-label={`Scene ${index + 1}: ${STORY_CHAPTERS[index]}`}
            data-visited={index < currentIndex}
            disabled={locked || !ready[index]}
            onClick={() => onSelectScene(index)}>
            <span aria-hidden="true" />
          </button>
        ))}
      </nav>
      <span className={styles.chapter}>{STORY_CHAPTERS[currentIndex]}</span>
    </div>
  );
}
