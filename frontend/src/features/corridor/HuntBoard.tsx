"use client";

import { useId, type CSSProperties } from "react";
import { ArrowUp, DoorClosed, KeyRound, LockKeyhole, Skull, TriangleAlert } from "lucide-react";
import { AvatarPortrait } from "@/components/game/AvatarPortrait";
import {
  huntCol, huntNeighbor, huntRow, huntVisible, huntVisibilityRadius, huntWalkable, huntWarning, HUNT_SIZE,
  type HuntDirection, type HuntMaze, type HuntState,
} from "@/engine/corridorHunt";
import type { AvatarId } from "@/types";
import styles from "./HuntScene.module.css";

export const corridorArt = "/images/corridor/assets";
export const corridorLayer = (name: string) => `${corridorArt}/layers/${name}.webp`;
const cells = Array.from({ length: HUNT_SIZE * HUNT_SIZE }, (_, index) => index);
const facingAngle: Record<HuntDirection, number> = { right: 0, down: 90, left: 180, up: 270 };
const tilePosition = (cell: number) => ({ "--col": huntCol(cell), "--row": huntRow(cell) }) as CSSProperties;
const markers = { key: KeyRound, locker: LockKeyhole, glass: TriangleAlert, curse: TriangleAlert };

function TileProp({ id }: { id: string }) {
  const Marker = markers[id as keyof typeof markers];
  return <>
    <span className={styles.prop} data-prop={id}
      style={{ backgroundImage: `url("${corridorLayer(id === "shutter-open" ? "shutter" : id)}")` }} />
    {Marker && <span className={styles.tileMarker} data-marker={id}><Marker /></span>}
  </>;
}

export function HuntBoard({ maze, state, avatar, reduced, hint }: {
  maze: HuntMaze; state: HuntState; avatar: AvatarId; reduced: boolean; hint?: HuntDirection;
}) {
  const clipId = useId();
  const locationId = useId();
  const visible = new Set(huntVisible(maze, state.phase, state.player, huntVisibilityRadius(state)));
  const seen = new Set(state.seen);
  const playerFrame = state.moveAt > state.tick ? Math.floor(state.tick / 2) % 2 : 0;
  const monsterFrame = Math.floor(state.tick / 3) % 2;
  const aimX = huntCol(state.player) + .5;
  const aimY = huntRow(state.player) + .48;
  const warning = huntWarning(state);
  const exits = (["up", "right", "down", "left"] as const)
    .filter(direction => huntWalkable(maze, state.phase, huntNeighbor(state.player, direction)));

  return (
    <section className={styles.board} aria-label="Corridor maze"
      aria-describedby={locationId}
      data-testid="hunt-board"
      data-tick={state.tick} data-player-cell={state.player} data-mode={state.mode}
      data-hidden={state.hidden} data-flashlight={state.flashlight} data-mood={state.mood}
      data-phase={state.phase} data-reduced={reduced}>
      <p id={locationId} className="sr-only">
        Row {huntRow(state.player) + 1}, column {huntCol(state.player) + 1}. Open passages {exits.join(", ")}.
        {!state.key && visible.has(maze.key) && ` Security Key visible at row ${huntRow(maze.key) + 1}, column ${huntCol(maze.key) + 1}.`}
      </p>
      <div className={styles.world} data-testid="hunt-world">
        {cells.map((cell) => {
          const inSight = visible.has(cell);
          const floor = huntWalkable(maze, state.phase, cell);
          const shutter = maze.shifts.includes(cell);
          const locker = maze.lockers.includes(cell);
          return (
            <div key={cell} className={styles.tile} style={tilePosition(cell)} aria-hidden="true"
              data-lit={inSight} data-seen={seen.has(cell)} data-floor={floor}
              data-warning={shutter && warning && inSight} data-locker-active={locker && state.hidden && state.player === cell}
              data-material={maze.curses.includes(cell) ? "curse" : maze.glass.includes(cell) ? "glass" : cell % 7 === 0 ? "cracked" : "floor"}>
              {inSight && <>
                {shutter && <TileProp id={floor ? "shutter-open" : "shutter"} />}
                {locker && <><TileProp id="locker" /><TileProp id="locker-open" /></>}
                {maze.key === cell && !state.key && <TileProp id="key" />}
                {maze.glass.includes(cell) && <TileProp id="glass" />}
                {maze.curses.includes(cell) && <TileProp id="curse" />}
              </>}
              {maze.exit === cell && seen.has(cell) && (
                <span className={styles.exitDoor} data-prop="exit"><span>EXIT</span></span>
              )}
              {hint && cell === huntNeighbor(state.player, hint) && (
                <span className={styles.routeArrow} style={{ rotate: `${facingAngle[hint] + 90}deg` }}><ArrowUp /></span>
              )}
            </div>
          );
        })}
        {state.flashlight && !state.hidden && (
          <svg viewBox="0 0 11 11" className={styles.beam} aria-hidden="true">
            <defs>
              <clipPath id={clipId}>{Array.from(visible).filter(cell => huntWalkable(maze, state.phase, cell))
                .map(cell => <rect key={cell} x={huntCol(cell)} y={huntRow(cell)} width={1.006} height={1.006} />)}</clipPath>
              <radialGradient id={`${clipId}-light`} cx="0%" cy="50%" r="95%">
                <stop stopColor="#fff5c4" stopOpacity=".61" />
                <stop offset="100%" stopColor="#e9cb8c" stopOpacity=".03" />
              </radialGradient>
            </defs>
            <g clipPath={`url(#${clipId})`}>
              <path d={`M${aimX} ${aimY} l5 -2.55 q1.05 2.55 0 5.1 Z`}
                transform={`rotate(${facingAngle[state.facing]} ${aimX} ${aimY})`} fill={`url(#${clipId}-light)`} />
            </g>
          </svg>
        )}
        <div className={`${styles.actor} ${styles.player}`} style={tilePosition(state.player)}
          data-protected={state.tick < state.guardUntil} data-concealed={state.hidden} aria-hidden={state.hidden}>
          <span className={styles.actorSprite} style={{ backgroundImage: `url("${corridorLayer(`player-${state.facing}-${playerFrame}`)}")` }} />
          <span className={styles.avatarMarker}><AvatarPortrait avatarId={avatar} size="sm" /></span>
        </div>
        <div className={`${styles.actor} ${styles.monster}`} style={tilePosition(state.monster)}
          data-visible={visible.has(state.monster)} data-mood={state.mood} aria-hidden="true">
          <span className={styles.actorSprite} style={{ backgroundImage: `url("${corridorLayer(`monster-${state.monsterFacing}-${monsterFrame}`)}")` }} />
        </div>
      </div>
    </section>
  );
}

export function HuntMiniMap({ maze, state }: { maze: HuntMaze; state: HuntState }) {
  const passages = state.seen.filter(cell => huntWalkable(maze, state.phase, cell));
  const x = huntCol(state.player) + .5;
  const y = huntRow(state.player) + .5;
  return (
    <aside className={styles.mapPanel} aria-label="Map and maze legend">
      <figure className={styles.miniMap} aria-label="Discovered passages">
        <figcaption>Discovered passages</figcaption>
        <svg viewBox="0 0 11 11" aria-hidden="true">
          {passages.map(cell => (
            <rect key={cell} x={huntCol(cell) + .05} y={huntRow(cell) + .05} width=".9" height=".9" rx=".1" fill="#aa91bc" />
          ))}
          <path data-player-marker="" d={`M${x} ${y - .47} l.37 .79 -.37 -.16 -.37 .16 Z`}
            transform={`rotate(${facingAngle[state.facing] + 90} ${x} ${y})`} fill="#fff4c9" stroke="#382048" strokeWidth=".08" />
        </svg>
        <p><span aria-hidden="true">▲</span> You <span className="sr-only">are at row {y + .5}, column {x + .5}.</span></p>
      </figure>
      <ul className={styles.legend} aria-label="Maze symbols">
        <li><i data-swatch="path" />Path</li><li><i data-swatch="wall" />Wall</li>
        <li data-marker="locker"><LockKeyhole aria-hidden />Locker</li>
        <li data-marker="glass"><TriangleAlert aria-hidden />Glass</li>
        <li data-marker="curse"><TriangleAlert aria-hidden />Curse</li>
        <li data-marker="key"><KeyRound aria-hidden />Key</li>
        <li data-marker="exit"><DoorClosed aria-hidden />Exit</li>
      </ul>
      <section className={styles.penalties} aria-label="Score penalties">
        <h2>Score penalties</h2>
        <dl>
          <div><dt><Skull aria-hidden />Monster caught</dt><dd>−10 points</dd></div>
          <div><dt><TriangleAlert aria-hidden />Cursed floor</dt><dd>−5 points</dd></div>
          <div><dt><TriangleAlert aria-hidden />Broken glass</dt><dd>0 points</dd></div>
        </dl>
        <p>Broken glass makes noise.</p>
      </section>
      <section className={styles.interactionControls} aria-label="Interaction Controls">
        <h2>Interaction Controls</h2>
        <p>Press <kbd>E</kbd> to collect the key.</p>
        <p>Press <kbd>E</kbd> at the exit door to escape after collecting the key.</p>
      </section>
    </aside>
  );
}

export function hintDirection(from: number, to: number) {
  return (["up", "right", "down", "left"] as const).find(dir => huntNeighbor(from, dir) === to);
}
