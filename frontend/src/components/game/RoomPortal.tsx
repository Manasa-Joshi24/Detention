"use client";

import { useId, useRef, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { BookOpen, Check, DoorClosed, FlaskConical, Footprints, Library, LockKeyhole, LockKeyholeOpen, Sparkles } from "lucide-react";
import type { LevelId, RoomVisualState } from "@/types";
import styles from "./CinematicMap.module.css";

export type PortalId = LevelId | "gate";
export type PortalState = RoomVisualState | "sealed" | "ready";

const ART_CROPS: Record<PortalId, string> = {
  1: "124 535 232 103",
  2: "342 346 179 62",
  3: "519 560 194 84",
  4: "702 342 189 60",
  gate: "881 565 190 88",
};

export function PortalArtwork({ id }: { id: PortalId }) {
  return <svg className={styles.portalArt} viewBox={ART_CROPS[id]} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <image href="/images/map/school-map-reference.png" width="1672" height="941" />
  </svg>;
}

export const ROOM_ICONS = {
  1: BookOpen, 2: Library, 3: Footprints, 4: FlaskConical, gate: DoorClosed,
};

export const STATUS_LABELS: Record<PortalState, string> = {
  active: "Active", completed: "Completed", locked: "Locked", unlocked: "Unlocked",
  sealed: "Sealed", ready: "Unlocked",
};

interface RoomPortalProps {
  id: PortalId;
  name: string;
  state: PortalState;
  score?: string;
  description?: string;
  reward?: string;
  selected?: boolean;
  entry?: boolean;
  reveal?: boolean;
  celebratory?: boolean;
  disabled?: boolean;
  feedback?: number;
  selection?: number;
  style: CSSProperties;
  children?: ReactNode;
  onSelect: () => void;
  onHover: () => void;
}

export function RoomPortal({
  id, name, state, score, description, reward, selected, entry, reveal, celebratory, disabled,
  feedback, selection, style, children, onSelect, onHover,
}: RoomPortalProps) {
  const descriptionId = useId();
  const StatelyIcon = ROOM_ICONS[id];
  const locked = state === "locked" || state === "sealed";
  const Icon = locked ? LockKeyhole : state === "completed" ? Check : StatelyIcon;
  const pointerRef = useRef<HTMLButtonElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);

  function tilt(event: PointerEvent<HTMLButtonElement>) {
    if (event.pointerType !== "mouse") return;
    const rect = portalRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    event.currentTarget.style.setProperty("--tilt-x", `${-y * 9}deg`);
    event.currentTarget.style.setProperty("--tilt-y", `${x * 9}deg`);
  }

  function resetTilt() {
    pointerRef.current?.style.removeProperty("--tilt-x");
    pointerRef.current?.style.removeProperty("--tilt-y");
  }

  return (
    <div className={styles.portalAnchor} style={style} ref={portalRef}
      data-portal={id} data-state={state} data-selected={selected || undefined}
      data-entry-target={entry || undefined} data-unlock={reveal || undefined}
      data-completion={celebratory || undefined}>
      <button ref={pointerRef} type="button" className={styles.portal}
        aria-label={`${name} (${STATUS_LABELS[state]})${score ? `, ${score} points` : ""}`}
        aria-pressed={id === "gate" ? undefined : !!selected}
        aria-describedby={description ? descriptionId : undefined} disabled={disabled}
        onPointerEnter={event => { if (event.pointerType === "mouse") onHover(); }}
        onPointerMove={tilt} onPointerLeave={resetTilt} onClick={onSelect}>
        <span className={styles.portalVisual}>
          <span className={styles.portalSurface}>
            <PortalArtwork id={id} />
            <span className={styles.portalShade} />
            <span className={styles.portalSweep} />
            <span className={styles.portalInfo}>
              <span className={styles.portalTitle}>{name}</span>
              {children ?? (
                <span className={styles.status}>
                  {locked ? <LockKeyhole size={11} /> : state === "completed" ? <Check size={12} /> : <Sparkles size={11} />}
                  {STATUS_LABELS[state]}{score && <b>{score}</b>}
                </span>
              )}
              {reward && <span className={styles.rewardCollected} title={reward}><Check size={11} /> {reward}</span>}
            </span>
          </span>
          <span key={feedback} className={styles.portalCrest} data-rattle={feedback ? true : undefined} aria-hidden="true">
            <Icon size={20} strokeWidth={1.6} />
            {reveal && <LockKeyholeOpen className={styles.openingLock} size={20} />}
          </span>
          {(selected || reveal) && <span key={selection} className={styles.ripple} aria-hidden="true" />}
          <span className={styles.portalSparks} aria-hidden="true"><i /><i /><i /><i /></span>
        </span>
      </button>
      {description && <span id={descriptionId} className={styles.portalTooltip}>{description}</span>}
    </div>
  );
}
