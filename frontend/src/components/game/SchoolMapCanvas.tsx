"use client";

import { useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { LockKeyhole, Shield, UnlockKeyhole } from "lucide-react";
import type { LevelId, LevelMetadata, LevelScores, RoomVisualState } from "@/types";
import { RoomPortal, type PortalId } from "./RoomPortal";
import styles from "./CinematicMap.module.css";

const PORTALS: readonly PortalId[] = [1, 2, 3, 4, "gate"];
const desktop = [[11, 74], [30, 27], [50, 74], [70, 27], [89, 74]];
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
  reduced: boolean;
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
  filament: string;
  start: [number, number];
  end: [number, number];
}

function connectPortals(source: DOMRect, target: DOMRect, bounds: DOMRect): RouteSegment {
  const across = Math.sign(target.left - source.left);
  const down = Math.sign(target.top - source.top);
  // Stable anchors at opposite sides of the illustrated stone shelves.
  const x1 = source.left - bounds.left + source.width * (.5 + across * .36);
  const x2 = target.left - bounds.left + target.width * (.5 - across * .36);
  const y1 = source.top - bounds.top + source.height * .65;
  const y2 = target.top - bounds.top + target.height * .65;
  const reach = Math.min(62, Math.abs(y2 - y1) * .36) * across;
  const fall = (y2 - y1) * .38;

  return {
    start: [x1, y1],
    end: [x2, y2],
    path: `M ${x1},${y1} C ${x1 + reach},${y1 + fall * .28} ${x2 - reach},${y2 - fall * .28} ${x2},${y2}`,
    filament: `M ${x1},${y1} C ${x1 + reach * 1.25},${y1 - down * 30} ${x2 - reach * 1.25},${y2 + down * 25} ${x2},${y2}`,
  };
}

function EscapePath({ segments, completed, unlocked, gateReady, escaped, newUnlocks, gateOpened, reduced }: {
  segments: readonly RouteSegment[];
  newUnlocks: readonly LevelId[];
  gateOpened: boolean;
  completed: readonly LevelId[];
  unlocked: readonly LevelId[];
  gateReady: boolean;
  escaped: boolean;
  reduced: boolean;
}) {
  const id = useId();
  const final = segments[3];
  const finalPaint = (layer: string) => ({ stroke: `url(#${id}-${layer})` });

  return (
    <svg className={styles.paths} aria-hidden="true">
      <defs>
        <filter id={`${id}-bloom`} x="-60%" y="-45%" width="220%" height="190%" colorInterpolationFilters="sRGB">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        {final && [
          ["glow", "#aa35ff", "#ffab32"],
          ["energy", "#ae52ff", "#ffc457"],
          ["core", "#f3d6ff", "#fff3ba"],
        ].map(([layer, violet, gold]) => (
          <linearGradient key={layer} id={`${id}-${layer}`} gradientUnits="userSpaceOnUse"
            x1={final.start[0]} y1={final.start[1]} x2={final.end[0]} y2={final.end[1]}>
            <stop stopColor={escaped ? "#35ec9b" : violet} />
            <stop offset=".32" stopColor={escaped ? "#74ffc1" : violet} />
            <stop offset="1" stopColor={gold} />
          </linearGradient>
        ))}
      </defs>
      {segments.map(({ path, filament }, index) => {
        const source = PORTALS[index];
        const destination = PORTALS[index + 1];
        const toGate = destination === "gate";
        const state = toGate
          ? (gateReady ? (escaped ? "completed" : "active") : "locked")
          : completed.includes(destination) ? "completed"
          : unlocked.includes(destination) ? "active" : "locked";
        const starter = index === 0 && state === "locked" && unlocked.includes(1) && !completed.includes(1);

        return <g key={source} data-path={`${source}-${destination}`} data-state={state}>
          <path className={styles.pathGlow} d={path} filter={`url(#${id}-bloom)`} style={toGate ? finalPaint("glow") : undefined} />
          <path className={styles.pathEnergy} d={path} style={toGate ? finalPaint("energy") : undefined} />
          <path className={styles.filament} d={filament} style={toGate ? finalPaint("energy") : undefined} />
          <path className={styles.pathCore} d={path} style={toGate ? finalPaint("core") : undefined} />
          <path className={styles.pathCurrent} d={path} pathLength={100} data-path-starter={starter || undefined}
            style={toGate ? finalPaint("core") : undefined} />
          {!reduced && [0, 1, 2, 3, 4, 5].map(mote => (
            <g key={mote} className={styles.pathMote}>
              <ellipse rx={mote % 2 ? 3.6 : 5} ry="1.65" />
              <circle r={mote % 2 ? 1 : 1.6} cy={mote % 2 ? -5 : 4} />
              <animateMotion path={mote % 2 ? filament : path} rotate="auto"
                begin={`${-(index * .47 + mote * .72)}s`} dur={mote % 2 ? "4.5s" : "3.8s"} repeatCount="indefinite" />
              {toGate && <animate attributeName="fill" values="#f3d6ff;#f3d6ff;#fff3ba"
                begin={`${-(index * .47 + mote * .72)}s`} dur={mote % 2 ? "4.5s" : "3.8s"} repeatCount="indefinite" />}
            </g>
          ))}
          {(toGate ? gateOpened : newUnlocks.includes(destination)) &&
            <path className={styles.pathReveal} d={path} pathLength="1" />}
        </g>;
      })}
    </svg>
  );
}

function PathArrows({ segments, completed, unlocked, gateReady, escaped, reduced }: {
  segments: readonly RouteSegment[];
  completed: readonly LevelId[];
  unlocked: readonly LevelId[];
  gateReady: boolean;
  escaped: boolean;
  reduced: boolean;
}) {
  return (
    <svg className={`${styles.paths} ${styles.arrowLayer}`} aria-hidden="true">
      {segments.map(({ path }, index) => {
        const destination = PORTALS[index + 1];
        const state = destination === "gate"
          ? (gateReady ? (escaped ? "completed" : "active") : "locked")
          : completed.includes(destination) ? "completed"
          : unlocked.includes(destination) ? "active" : "locked";
        return <g key={index} data-state={state}>
          {(reduced ? [0] : [0, 1]).map(arrow => (
            <path key={arrow} className={styles.pathArrow} d="M -13,-12 L 8,0 L -13,12 L -6,0 Z">
              <animateMotion path={path} rotate="auto" keyPoints={reduced ? "0.5;0.5" : "0.3;0.7"} keyTimes="0;1"
                calcMode="linear" begin={`${-arrow * 1.2}s`} dur="2.4s" repeatCount="indefinite" />
            </path>
          ))}
        </g>;
      })}
    </svg>
  );
}

export function SchoolMapCanvas({
  levels, levelStates, selected, scores, completed, unlocked, gateReady, newUnlocks, newClears,
  gateOpened, escaped, reduced, entryTarget, feedback, selection, onSelect, onHover,
}: MapCanvasProps) {
  const networkRef = useRef<HTMLDivElement>(null);
  const [segments, setSegments] = useState<RouteSegment[]>([]);

  useLayoutEffect(() => {
    const network = networkRef.current;
    if (!network) return;
    const portals = [...network.querySelectorAll<HTMLElement>("[data-portal]")];

    // Observe layout boxes while the artwork floats inside the stable portal controls.
    const measure = () => {
      const bounds = network.getBoundingClientRect();
      const rooms = portals.map(portal => portal.getBoundingClientRect());
      setSegments(rooms.slice(0, -1).map((room, index) => connectPortals(room, rooms[index + 1], bounds)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(network);
    portals.forEach(portal => observer.observe(portal));
    return () => observer.disconnect();
  }, []);

  return (
    <section className={styles.mapCanvas} aria-labelledby="map-heading">
      <header className={styles.mapTitle}>
        <span className={styles.schoolCrest} aria-hidden="true"><Shield size={40} strokeWidth={1} /><b>OH</b></span>
        <div>
          <h1 id="map-heading" className="font-display">Eastervale Academy</h1>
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
        <EscapePath segments={segments} completed={completed} unlocked={unlocked} gateReady={gateReady} escaped={escaped} newUnlocks={newUnlocks} gateOpened={gateOpened} reduced={reduced} />
        <div className={styles.foregroundMist} aria-hidden="true" />
        <PathArrows segments={segments} completed={completed} unlocked={unlocked} gateReady={gateReady} escaped={escaped} reduced={reduced} />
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
