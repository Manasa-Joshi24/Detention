"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { LockKeyhole, Shield, UnlockKeyhole } from "lucide-react";
import type { LevelId, LevelMetadata, LevelScores, RoomVisualState } from "@/types";
import { RoomPortal, type PortalId } from "./RoomPortal";
import styles from "./CinematicMap.module.css";

const PORTALS: readonly PortalId[] = [1, 2, 3, 4, "gate"];
const desktop = [[12, 68], [30, 23], [48, 68], [66, 23], [87, 68]];
const mobile = [[31, 10], [67, 30], [33, 50], [67, 70], [36, 90]];
const statusLegend = ["completed", "active", "unlocked", "locked"] as const;

interface MapCanvasProps {
  levels: readonly LevelMetadata[];
  levelStates: Record<LevelId, RoomVisualState>;
  selected: LevelId;
  scores: LevelScores;
  completed: readonly LevelId[];
  unlocked: readonly LevelId[];
  gateReady: boolean;
  escaped: boolean;
  newUnlocks: readonly LevelId[];
  newClears: readonly LevelId[];
  gateOpened: boolean;
  entryTarget?: PortalId;
  feedback?: { id: PortalId; count: number };
  selection: number;
  onSelect: (id: PortalId) => void;
  onHover: () => void;
}

function placement(index: number): CSSProperties {
  const [dx, dy] = desktop[index];
  const [mx, my] = mobile[index];
  return { "--dx": dx + "%", "--dy": dy + "%", "--mx": mx + "%", "--my": my + "%" } as CSSProperties;
}

interface RouteSegment {
  path: string;
  arrow: string;
}

function connectPortals(source: DOMRect, target: DOMRect, bounds: DOMRect): RouteSegment {
  const across = Math.sign(target.left + target.width / 2 - source.left - source.width / 2);
  const down = Math.sign(target.top - source.top);
  const x1 = source.left - bounds.left + source.width * (.5 + across * .28);
  const x2 = target.left - bounds.left + target.width * (.5 - across * .28);
  const y1 = source.top - bounds.top + source.height * (.5 + down * .46);
  const y2 = target.top - bounds.top + target.height * (.5 - down * .46);
  const midY = (y1 + y2) / 2;
  const angle = Math.atan2(y2 - y1, 2 * (x2 - x1)) * 180 / Math.PI;

  return {
    path: `M ${x1},${y1} C ${x1},${midY} ${x2},${midY} ${x2},${y2}`,
    arrow: `translate(${(x1 + x2) / 2} ${midY}) rotate(${angle})`,
  };
}

function EscapePath({ segments, completed, unlocked, gateReady, escaped }: {
  segments: readonly RouteSegment[];
  completed: readonly LevelId[];
  unlocked: readonly LevelId[];
  gateReady: boolean;
  escaped: boolean;
}) {
  return (
    <svg className={styles.paths} aria-hidden="true">
      {segments.map(({ path, arrow }, index) => {
        const source = PORTALS[index];
        const destination = PORTALS[index + 1];
        const state = destination === "gate"
          ? (gateReady ? (escaped ? "completed" : "active") : "locked")
          : completed.includes(destination) ? "completed"
          : unlocked.includes(destination) ? "active" : "locked";
        const starter = index === 0 && state === "locked" && unlocked.includes(1) && !completed.includes(1);

        return <g key={source} data-path={`${source}-${destination}`} data-state={state}>
          <path className={styles.pathTrack} d={path} />
          <path className={styles.pathGlow} d={path} />
          <path className={styles.pathDots} d={path} />
          {state === "active" && <path className={styles.pathFlow} d={path} pathLength={100} />}
          {starter && <path className={styles.pathStarter} d={path} pathLength={100} data-path-starter />}
          <path className={styles.pathArrow} d="M -3 -4 L 2 0 L -3 4" transform={arrow} />
        </g>;
      })}
    </svg>
  );
}

export function SchoolMapCanvas({
  levels, levelStates, selected, scores, completed, unlocked, gateReady, newUnlocks, newClears,
  gateOpened, escaped, entryTarget, feedback, selection, onSelect, onHover,
}: MapCanvasProps) {
  const networkRef = useRef<HTMLDivElement>(null);
  const [segments, setSegments] = useState<RouteSegment[]>([]);

  useLayoutEffect(() => {
    const network = networkRef.current;
    if (!network) return;
    const portals = [...network.querySelectorAll<HTMLElement>("[data-portal]")];

    // Observe layout boxes while the artwork floats inside the stable portal controls.
    const observer = new ResizeObserver(() => {
      const bounds = network.getBoundingClientRect();
      const rooms = portals.map(portal => portal.getBoundingClientRect());
      setSegments(rooms.slice(0, -1).map((room, index) => connectPortals(room, rooms[index + 1], bounds)));
    });
    observer.observe(network);
    portals.forEach(portal => observer.observe(portal));
    return () => observer.disconnect();
  }, []);

  return (
    <section className={styles.mapCanvas} aria-labelledby="map-heading">
      <header className={styles.mapTitle}>
        <span className={styles.schoolCrest} aria-hidden="true"><Shield size={40} strokeWidth={1} /><b>OH</b></span>
        <div>
          <h1 id="map-heading" className="font-display">Oakridge High</h1>
          <p>The Midnight Map</p>
        </div>
      </header>
      <div className={styles.mapGuide}>
        <p>Follow the glowing path to unlock the main gate.</p>
        <ul className={styles.legend} aria-label="Room status legend">
          {statusLegend.map(state => <li key={state} data-state={state}>{state}</li>)}
        </ul>
      </div>
      <div ref={networkRef} className={styles.network} data-testid="escape-path">
        <EscapePath segments={segments} completed={completed} unlocked={unlocked} gateReady={gateReady} escaped={escaped} />
        {levels.map((level, index) => {
          const state = levelStates[level.id];
          return <RoomPortal key={level.id} id={level.id} name={level.shortName} state={state}
            score={state === "completed" ? `${scores[level.id]}/${level.maxScore}` : undefined}
            reward={state === "completed" ? level.rewardLabel : undefined}
            description={state === "locked" ? undefined : level.description}
            selected={selected === level.id} entry={entryTarget === level.id}
            reveal={newUnlocks.includes(level.id)} celebratory={newClears.includes(level.id)}
            disabled={entryTarget !== undefined}
            feedback={feedback?.id === level.id ? feedback.count : undefined}
            selection={selected === level.id ? selection : undefined}
            style={placement(index)} onSelect={() => onSelect(level.id)} onHover={onHover} />;
        })}
        <RoomPortal id="gate" name="Main Exit Gate" state={gateReady ? "ready" : "sealed"}
          entry={entryTarget === "gate"} reveal={gateOpened} disabled={entryTarget !== undefined}
          feedback={feedback?.id === "gate" ? feedback.count : undefined}
          style={placement(4)} onSelect={() => onSelect("gate")} onHover={onHover}>
          <span className={styles.seals} aria-label={`${levels.length - completed.length} seals left`}>
            {levels.map(level => {
              const cleared = completed.includes(level.id);
              return <span key={level.id} data-cleared={cleared} data-breaking={newClears.includes(level.id)}
                title={`${level.shortName} seal ${cleared ? "cleared" : "intact"}`}>
                {cleared ? <UnlockKeyhole size={12} /> : <LockKeyhole size={12} />}
              </span>;
            })}
          </span>
          <span className={styles.status}>{gateReady ? "Unlocked" : `${levels.length - completed.length} seals left`}</span>
        </RoomPortal>
      </div>
    </section>
  );
}

export type SchoolMapCanvasProps = MapCanvasProps;
