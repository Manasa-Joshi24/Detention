"use client";

import { useId, useRef, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { BookOpen, Check, Crown, DoorClosed, FlaskConical, Footprints, Library, LockKeyhole, LockKeyholeOpen, Sparkles } from "lucide-react";
import type { LevelId, RoomVisualState } from "@/types";
import styles from "./CinematicMap.module.css";

export type PortalId = LevelId | "gate";
export type PortalState = RoomVisualState | "sealed" | "ready";

const ISLANDS: Record<PortalId, string> = {
  1: "classroom", 2: "library", 3: "corridor", 4: "laboratory", gate: "gate",
};

export function PortalArtwork({ id }: { id: PortalId }) {
  return <svg className={styles.portalArt} viewBox="0 0 512 512" aria-hidden="true">
    <image href={`/images/map/island-${ISLANDS[id]}.webp`} width="512" height="512" />
  </svg>;
}

function PlatformRing() {
  return <span className={styles.ringPlane} aria-hidden="true">
    <svg className={styles.islandRing} viewBox="0 0 160 160">
      <circle className={styles.ringRim} cx="80" cy="80" r="74" />
      <circle cx="80" cy="80" r="69" />
      <circle cx="80" cy="80" r="55" />
      <g className={styles.ringRunes}>
        {Array.from({ length: 14 }, (_, index) => (
          <path key={index} transform={`rotate(${index * 360 / 14} 80 80)`}
            d={index % 2 ? "M 75 19 L 80 14 L 85 19 L 80 24 Z M 80 14 V 24" : "M 76 23 L 80 15 L 84 23 M 77 20 H 83"} />
        ))}
      </g>
    </svg>
  </span>;
}

function ChainSeal({ breaking }: { breaking: boolean }) {
  const id = useId();
  return <span className={styles.chainSeal} data-breaking={breaking || undefined} aria-hidden="true">
    <svg className={styles.chains} viewBox="0 0 120 61">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1" gradientUnits="objectBoundingBox">
          <stop stopColor="#d4bfdc" />
          <stop offset=".34" stopColor="#72617e" />
          <stop offset=".61" stopColor="#332940" />
          <stop offset="1" stopColor="#ab8abc" />
        </linearGradient>
      </defs>
      {[-1, 1].map(direction => (
        <g key={direction} className={styles.chainLine} transform={`rotate(${direction * 24} 60 30)`}>
          <path d="M 8 29 Q 60 35 112 29" stroke="#170f20" strokeWidth="4" fill="none" />
          {Array.from({ length: 13 }, (_, index) => (
            <rect key={index} x={5 + index * 8} y={27 + Math.sin(index * Math.PI / 12) * 3}
              width="10" height={index % 2 ? 3.4 : 6} rx="1.8" fill="none" stroke={`url(#${id})`} strokeWidth="2.2" />
          ))}
        </g>
      ))}
    </svg>
    <span className={styles.chainLock}><LockKeyhole size={18} strokeWidth={2.1} /></span>
    {breaking && <span className={styles.chainBurst} />}
  </span>;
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
  const Icon = id === "gate" ? Crown : locked ? LockKeyhole : state === "completed" ? Check : StatelyIcon;
  const pointerRef = useRef<HTMLButtonElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);

  function tilt(event: PointerEvent<HTMLButtonElement>) {
    if (event.pointerType !== "mouse") return;
    const rect = portalRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    event.currentTarget.style.setProperty("--art-x", `${-x * 9}px`);
    event.currentTarget.style.setProperty("--art-y", `${-y * 7}px`);
    event.currentTarget.style.setProperty("--tilt-x", `${-y * 9}deg`);
    event.currentTarget.style.setProperty("--tilt-y", `${x * 9}deg`);
  }

  function resetTilt() {
    pointerRef.current?.style.removeProperty("--art-x");
    pointerRef.current?.style.removeProperty("--art-y");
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
          <span className={styles.islandScene}>
            <span className={styles.islandDepth}>
              <PortalArtwork id={id} />
              {(locked || reveal) && <ChainSeal breaking={Boolean(reveal)} />}
            </span>
            <span className={styles.islandPlaque}>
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
        </span>
        <span className={styles.islandShadow} aria-hidden="true" />
        <PlatformRing />
        <span className={styles.portalSparks} aria-hidden="true"><i /><i /><i /><i /><i /><i /></span>
      </button>
      {description && <span id={descriptionId} className={styles.portalTooltip}>{description}</span>}
    </div>
  );
}
