"use client";

import Image from "next/image";
import { motion } from "motion/react";
import type { CSSProperties, ReactNode } from "react";
import type { ArtefactId, BookId } from "@/engine/libraryTrials";
import styles from "./LibraryTrials.module.css";

export const libraryArt = "/images/library/assets";
export const titleCase = (id: string) => id[0].toUpperCase() + id.slice(1);
export const forbiddenFolio = `${libraryArt}/sprites/chained-folio.webp`;
export const riddleFolio = `${libraryArt}/riddle-manuscript.png`;
export const doorFrames = Array.from({ length: 6 }, (_, i) => `${libraryArt}/door-frames/frame-0${i + 1}.png`);

export function TrialSprite({ kind, id, className }: {
  kind: "book" | "artefact";
  id: BookId | ArtefactId;
  className?: string;
}) {
  return (
    <Image className={className} src={`${libraryArt}/sprites/${kind}-${id}.webp`}
      alt="" width={306} height={306} unoptimized draggable={false} />
  );
}

export function Librarian({ mood, className }: { mood: string; className?: string }) {
  return (
    <div className={`${styles.librarian} ${className ?? ""}`} data-mood={mood} aria-hidden="true">
      <Image src={`${libraryArt}/sprites/librarian.webp`} alt="" fill unoptimized loading="eager" fetchPriority="high" draggable={false} />
    </div>
  );
}

export function LibraryAtmosphere({ point, reduced }: { point: string; reduced: boolean }) {
  return (
    <div className={styles.atmosphere} aria-hidden="true">
      <motion.div className={styles.camera} data-point={point}
        animate={{ scale: reduced || point === "room" ? 1 : 1.24 }}
        transition={{ duration: reduced ? 0 : 0.85, ease: [0.2, 0.7, 0.2, 1] }}>
        <Image src={`${libraryArt}/library-background.png`} alt="" fill sizes="100vw" preload />
        <div className={styles.shadows} />
        {[0, 1, 2].map((index) => <i key={index} className={styles.candle} />)}
      </motion.div>
      <div className={styles.fog} />
      {Array.from({ length: 18 }, (_, i) => (
        <i key={i} className={styles.particle} style={{
          left: `${(13 + i * 29) % 99}%`, top: `${(19 + i * 17) % 91}%`,
          animationDelay: `${-i * 0.81}s`, animationDuration: `${5 + i % 7}s`,
        }} />
      ))}
    </div>
  );
}

export function Manuscript({ prompt, response, version, chained = false, turning = false, onTurned }: {
  prompt: ReactNode;
  response: ReactNode;
  version: string;
  chained?: boolean;
  turning?: boolean;
  onTurned?: () => void;
}) {
  return (
    <div className={`${styles.manuscript} ${chained ? styles.altarBook : ""}`} key={version}>
      <Image className={styles.manuscriptArtwork} src={chained ? forbiddenFolio : riddleFolio}
        alt="" fill unoptimized loading="eager" />
      <div className={`${styles.paper} ${styles.prompt}`}>{prompt}</div>
      <div className={`${styles.paper} ${styles.response}`}>{response}</div>
      {turning && <div className={styles.turningLeaf} data-testid="library-turning-page" aria-hidden="true" onAnimationEnd={onTurned} />}
    </div>
  );
}

export function LibraryDoor({ activeFrame, opening, reduced, children, status }: {
  activeFrame: number;
  opening: boolean;
  reduced: boolean;
  children?: ReactNode;
  status?: ReactNode;
}) {
  return (
    <section className={styles.doorShot} aria-label="Library exit" data-testid="library-door-scene"
      data-opening={opening} data-frame={activeFrame} data-through={activeFrame === 6}>
      <div className={styles.doorCamera}>
        <div className={styles.doorArt}>
          {doorFrames.map((src, index) => (
            <Image key={src} src={src} alt="" fill unoptimized loading="eager" draggable={false}
              aria-hidden="true" data-door-visible={index <= activeFrame} className={styles.doorFrame} />
          ))}
          {children}
          {opening && !reduced && (
            <>
              <TrialSprite kind="artefact" id="key" className={styles.lockKey} />
              <div className={styles.seal} aria-hidden="true" />
            </>
          )}
        </div>
        <div className={styles.doorLight} aria-hidden="true" />
        <div className={styles.doorFog} aria-hidden="true" />
        {Array.from({ length: 16 }, (_, index) => (
          <i key={index} className={styles.doorSpark} aria-hidden="true" style={{
            left: `${36 + (index * 13) % 29}%`, top: `${40 + (index * 19) % 42}%`,
            animationDelay: `${index * 0.047}s`,
          }} />
        ))}
      </div>
      {status}
    </section>
  );
}

export function floatDelay(index: number): CSSProperties {
  return { "--float-delay": `${-index * 0.47}s` } as CSSProperties;
}
