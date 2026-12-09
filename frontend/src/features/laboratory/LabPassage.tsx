"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { SkipForward } from "lucide-react";
import { audioService } from "@/services";
import styles from "./LabPassage.module.css";

export type LabPassageKind = "laboratory-exit" | "main-gate";

export function LabPassageArt({ kind, playing, reduced = false, arrived = false }: {
  kind: LabPassageKind; playing: boolean; reduced?: boolean; arrived?: boolean;
}) {
  return (
    <div aria-hidden="true" className={styles.scene} data-kind={kind} data-playing={playing} data-reduced={reduced} data-arrived={arrived}>
      <div className={styles.camera}>
        <div className={styles.art} />
        <div className={styles.destination}>
          <div className={styles.horizon} />
          <div className={styles.road} />
          <div className={styles.mist} />
        </div>
        <div className={styles.leftLeaf}><div className={styles.art} /></div>
        <div className={styles.rightLeaf}><div className={styles.art} /></div>
        <div className={styles.latch}><span /><span /></div>
      </div>
      <div className={styles.dawn} />
    </div>
  );
}

export function LabPassageOverlay({ kind, reduced, onFinish }: {
  kind: LabPassageKind; reduced: boolean; onFinish: () => void;
}) {
  const duration = reduced ? 850 : kind === "main-gate" ? 5300 : 4250;
  const finish = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    finish.current?.focus({ preventScroll: true });
    if (kind === "main-gate") audioService.setLaboratorySoundscape("dawn");
    audioService.playSfx("labShutdown");
    const opening = window.setTimeout(() => audioService.playSfx("labDoor"), reduced ? 120 : 875);
    const timer = window.setTimeout(onFinish, duration);
    return () => {
      window.clearTimeout(opening);
      window.clearTimeout(timer);
      if (kind === "main-gate") audioService.setLaboratorySoundscape(null);
    };
  }, [duration, kind, onFinish, reduced]);

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true"
      aria-label={kind === "main-gate" ? "Opening the school gate" : "Leaving the laboratory"}
      style={{ "--duration": `${duration}ms` } as CSSProperties}>
      <LabPassageArt kind={kind} playing reduced={reduced} />
      <button ref={finish} type="button" className={styles.skip} onClick={onFinish}>
        <SkipForward size={18} /> Skip cinematic
      </button>
    </div>
  );
}
