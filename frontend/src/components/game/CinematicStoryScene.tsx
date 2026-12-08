"use client";

import Image from "next/image";
import { useState, type CSSProperties } from "react";
import { motion } from "motion/react";
import { STORY_ROOM_POSITIONS, STORY_ROOM_REVEAL_TIMES } from "@/data/storyCinematics";
import type { StoryScene } from "@/types";
import styles from "./CinematicStory.module.css";

export type StoryTransition = "crossfade" | "sleep" | "message" | "exit" | "skip";
export const STORY_TRANSITION_MS: Record<StoryTransition, number> = {
  crossfade: 950,
  sleep: 1760,
  message: 1280,
  exit: 1120,
  skip: 360,
};

const cameraPaths = [
  { scale: [1.07, 1.14], x: ["-1.4%", "1.2%"], y: ["0%", "-0.5%"] },
  { scale: [1.01, 1.095], x: ["0%", "1.8%"], y: ["0%", "-0.8%"] },
  { scale: [1.065, 1.08], x: ["0%", "0.9%"], y: ["0%", "-0.8%"] },
  { scale: [1.015, 1.12], x: ["0%", "0.3%"], y: ["0%", "-1.1%"] },
];

function SceneAtmosphere({ index, simple }: { index: number; simple: boolean }) {
  return (
    <>
      <div className={styles.lighting} />
      {(index === 0 || index === 3) && !simple && (
        <div className={styles.particles}>
          {Array.from({ length: 15 }, (_, particle) => (
            <i key={particle} style={{
              left: `${15 + (particle * 37 % 74)}%`,
              top: `${12 + (particle * 23 % 73)}%`,
              width: particle % 3 === 0 ? 3 : 2,
              animationDuration: `${7 + particle % 5}s`,
              animationDelay: `-${particle * 0.74}s`,
            }} />
          ))}
        </div>
      )}
      {index === 2 && !simple && <><div className={styles.fog} /><div className={styles.shadows} /></>}
      {index === 3 && (
        <>
          <div className={styles.parchmentLight} />
          {!simple && <div className={styles.energyTrail} />}
          {STORY_ROOM_POSITIONS.map(({ name, x, y }, index) => (
            <div key={name} className={styles.roomLight} style={{
              left: `${x}%`,
              top: `${y}%`,
              animationDelay: `${STORY_ROOM_REVEAL_TIMES[index]}s`,
            }} />
          ))}
        </>
      )}
      <div className={styles.vignette} />
    </>
  );
}

interface CinematicStorySceneProps {
  scene: StoryScene;
  index: number;
  active: boolean;
  outgoing: boolean;
  simple: boolean;
  transition: StoryTransition | null;
  onReady: (index: number) => void;
}

export function CinematicStoryScene({
  scene, index, active, outgoing, simple, transition, onReady,
}: CinematicStorySceneProps) {
  const [loadedSource, setLoadedSource] = useState("");
  const waking = transition === "sleep" && active && index === 2 && !simple;
  const duration = simple ? 0.18 : transition === "message" ? 1.1 : 0.8;

  return (
    <motion.div
      className={styles.scene}
      data-scene={index + 1}
      data-active={active}
      aria-hidden={!active}
      initial={false}
      animate={{ opacity: active || outgoing ? 1 : 0 }}
      transition={{ duration: transition === "sleep" || (!active && !outgoing) ? 0 : duration }}
      style={{
        zIndex: active ? 2 : outgoing ? 1 : 0,
        "--portrait-art": loadedSource ? `url("${loadedSource}")` : undefined,
      } as CSSProperties}
    >
      <div className={styles.canvas}>
        <motion.div
          className={styles.focus}
          initial={false}
          animate={waking ? {
            x: [-4, 3, -2, 0],
            y: [3, -2, 1, 0],
            filter: ["blur(3px)", "blur(1px)", "blur(0px)"],
          } : { x: 0, y: 0, filter: "blur(0px)" }}
          transition={waking ? { duration: 0.75, delay: 0.17, ease: "easeOut" } : { duration: 0 }}
          data-sleeping={transition === "sleep" && active && index === 1 && !simple}
        >
          <motion.div
            className={styles.camera}
            initial={{ scale: 1, x: "0%", y: "0%" }}
            animate={!simple && (active || outgoing) ? cameraPaths[index] : { scale: 1, x: 0, y: 0 }}
            transition={{ duration: simple ? 0 : 22, ease: "easeOut" }}
          >
            <Image
              src={scene.expectedImagePath}
              alt={scene.alt}
              fill
              sizes="(max-aspect-ratio: 4/5) 115vw, (max-aspect-ratio: 16/9) 180vh, 100vw"
              loading="eager"
              fetchPriority={index === 0 ? "high" : "low"}
              onLoad={(event) => {
                const image = event.currentTarget;
                setLoadedSource(image.currentSrc);
                void image.decode().catch(() => undefined).then(() => onReady(index));
              }}
              onError={() => onReady(index)}
            />
            {(active || outgoing) && <SceneAtmosphere index={index} simple={simple} />}
          </motion.div>
        </motion.div>
      </div>
    </motion.div>
  );
}

export function CinematicStoryTransition({ kind, simple }: { kind: StoryTransition; simple: boolean }) {
  if (simple) return null;

  if (kind === "sleep") {
    return (
      <div className={styles.transition} aria-hidden="true">
        {(["top", "bottom"] as const).map((side) => (
          <motion.div
            key={side}
            className={styles.eyelid}
            data-side={side}
            initial={{ scaleY: 0 }}
            animate={{ scaleY: [0, 1, 1, 0] }}
            transition={{ duration: 1.76, times: [0, 0.39, 0.59, 1], ease: "easeInOut" }}
          />
        ))}
        <motion.span className={styles.passingTime} initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0, 1, 1, 0, 0] }}
          transition={{ duration: 1.76, times: [0, 0.39, 0.45, 0.54, 0.59, 1] }}
        >
          12:00 AM
        </motion.span>
      </div>
    );
  }

  if (kind === "crossfade") return null;
  if (kind === "exit") {
    return (
      <div className={styles.transition} aria-hidden="true">
        <motion.div className={styles.transition} data-effect="exit" initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0.65] }} transition={{ duration: 0.88, times: [0, 0.57, 1] }} />
        <motion.div className={styles.transition} data-effect="skip" initial={{ opacity: 0 }}
          animate={{ opacity: 1 }} transition={{ delay: 0.64, duration: 0.43, ease: "easeInOut" }} />
      </div>
    );
  }

  return (
    <motion.div
      aria-hidden="true"
      className={styles.transition}
      data-effect={kind}
      initial={{ opacity: 0 }}
      animate={{ opacity: kind === "message" ? [0, 0.66, 0] : 1 }}
      transition={{ duration: STORY_TRANSITION_MS[kind] / 1000, ease: "easeInOut" }}
    />
  );
}
