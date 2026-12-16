"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { LibraryDoorInRoom } from "@/components/animations/DoorTransition";
import { LIBRARY_DOOR as D } from "@/data/doorTransitions";
import { audioService } from "@/services";
import type { AudioCue } from "@/services/audio";
import styles from "./LibraryDoorCinematic.module.css";

const [CW, CH] = D.canvas;
const [RX, RY, RW] = D.inRoom;
const [AX, AY, AW, AH] = D.aperture;
const K = RW / AW; // door coords -> room coords
const OX = RX - AX * K, OY = RY - AY * K;
const toRoom = (x: number, y: number) => [OX + x * K, OY + y * K] as const;
const DOOR_C = toRoom(AX + AW / 2, AY + AH / 2);
const KEYHOLE = toRoom(D.keyhole[0], D.keyhole[1]);
const FEATHER = .06; // soft edge of the door shot while it fades in over the room
const DOOR_BOUNDS = [OX + CW * K * FEATHER, OY + CH * K * FEATHER, OX + CW * K * (1 - FEATHER), OY + CH * K * (1 - FEATHER)] as const;
const DOOR_ZOOM = 2.95, LOCK_ZOOM = 4.4, THROUGH_ZOOM = 9.2;
// Key art is 546 x 266, pointing right, teeth down: tip at x 0.991, shaft axis at y 0.528.
const KEY_W = 300, KEY_H = KEY_W * 266 / 546, KEY_TIP = .991 * KEY_W, KEY_AXIS = .528 * KEY_H;
const RELEASE = 4.4, EXIT_END = 8.1, ENTER_END = 3.05;
const EXIT_CUES: [number, AudioCue][] = [[.35,"step"],[.9,"step"],[1.45,"step"],[3.62,"key"],[3.78,"stamp"],[3.92,"rotate"],
  [RELEASE + .05,"unlock"],[5.5,"libraryDoor"],[6.6,"step"]];
const ENTER_CUES: [number, AudioCue][] = [[.3,"step"],[.85,"step"],[1.4,"step"],[1.95,"step"]];
const sources = [D.room, D.closed, D.left, D.right, D.frame, D.mask, D.beyond, D.lock, D.key, D.corridor];

const cache = new Map<string, Promise<void>>();
export function preloadLibraryDoor() {
  return Promise.all(sources.map(src => {
    let ready = cache.get(src);
    if (!ready) {
      const image = new window.Image();
      image.src = src;
      ready = image.decode().catch(() => { cache.delete(src); });
      cache.set(src, ready);
    }
    return ready;
  }));
}
const smooth = (t: number, a: number, b: number) => {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
const mix = (a: number, b: number, p: number) => a + (b - a) * p;

export interface LibraryDoorValidation { approved: boolean; onUnlock: () => void; error: string | null; onRetry: () => void }

/**
 * Library exit, score backdrop and Corridor entry share one plate on the room canvas; the
 * door-closed shot and all its registered layers sit inside it at the room door's exact rect.
 *  - exit:  room -> door -> lock, key in (tip masked) + turn, waits for the server, door opens.
 *  - still: the open doorway at the door framing (score-screen backdrop, first frame of entry).
 *  - enter: camera walks through the doorway and settles on the Corridor's own framing.
 */
export function LibraryDoorCinematic({ mode, reduced, validation, onDone }: {
  mode: "exit" | "still" | "enter"; reduced: boolean; validation?: LibraryDoorValidation; onDone?: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const plate = useRef<HTMLDivElement>(null);
  const paused = useRef(false);
  const skip = useRef(false);
  const done = useRef(false);
  const attempted = useRef(false);
  const [ready, setReady] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [pauseLabel, setPauseLabel] = useState(false);
  const approved = useEffectEvent(() => validation?.approved ?? true);
  const unlock = useEffectEvent(() => validation?.onUnlock());
  const finish = useEffectEvent(() => onDone?.());

  useEffect(() => {
    let live = true;
    void preloadLibraryDoor().then(() => { if (live) setReady(true); });
    return () => { live = false; };
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!el || !ready || done.current) return;
    const host: HTMLDivElement = el;
    if (mode !== "still") host.focus({ preventScroll: true });
    let raf = 0, elapsed = 0, previous = 0, nextCue = 0, holding = false;
    const set = (k: string, v: number | string) => host.style.setProperty("--" + k, String(v));
    const cues = mode === "enter" ? ENTER_CUES : EXIT_CUES;
    const end = mode === "enter" ? ENTER_END : EXIT_END;
    function frame(t: number) {
      const W = host.clientWidth, H = host.clientHeight;
      const k0 = Math.max(W / CW, H / CH);
      const sx = (W - k0 * CW) * .5, sy = (H - k0 * CH) * .54; // the Library room's own framing
      let zoom: number, cx: number, cy: number, z: number, onDoor = 1;
      if (mode === "exit") {
        const toDoor = smooth(t, .1, 1.95), lockIn = smooth(t, 2.1, 2.95), back = smooth(t, RELEASE + .1, 5.35);
        zoom = Math.exp(Math.log(DOOR_ZOOM) * toDoor);
        zoom = mix(mix(zoom, LOCK_ZOOM, lockIn), DOOR_ZOOM, back);
        cx = mix(mix(DOOR_C[0], KEYHOLE[0], lockIn), DOOR_C[0], back);
        cy = mix(mix(DOOR_C[1], KEYHOLE[1], lockIn), DOOR_C[1], back);
        z = smooth(t, .1, 1.6);
        onDoor = smooth(t, 1.6, 2.0);
        set("enter", reduced ? 1 : smooth(t, 0, .25));
        set("door", smooth(t, .95, 1.75));
        set("closed", 1 - smooth(t, 5.3, 5.5));
        set("room", 1 - smooth(t, 1.6, 2.0));
        set("lock", smooth(t, 2.55, 2.95) * (1 - smooth(t, RELEASE + .1, RELEASE + .45)));
        const keyIn = smooth(t, 2.95, 3.7);
        set("key-opacity", smooth(t, 2.9, 3.1) * (1 - smooth(t, RELEASE + .2, RELEASE + .6)));
        set("key-x", mix(-140, 24, keyIn) + "px");
        set("key-turn", smooth(t, 3.88, 4.35) * 65 + "deg");
        set("release", smooth(t, RELEASE, RELEASE + .18) * (1 - smooth(t, RELEASE + .3, RELEASE + 1.1)));
        set("swing", reduced ? (t >= end ? 1 : 0) : smooth(t, 5.5, 7.25));
        set("light", smooth(t, 5.4, 7.4));
      } else if (mode === "still") {
        zoom = DOOR_ZOOM; [cx, cy] = DOOR_C; z = 1;
        for (const [k, v] of [["enter",1],["door",1],["closed",0],["room",0],["lock",0],["key-opacity",0],["swing",1],["light",1]] as const) set(k, v);
      } else {
        const push = smooth(t, .05, 2.45);
        zoom = DOOR_ZOOM * Math.exp(Math.log(THROUGH_ZOOM / DOOR_ZOOM) * push * push * (2 - push));
        cx = DOOR_C[0]; cy = mix(DOOR_C[1], toRoom(0, AY + AH * .55)[1], push); z = 1;
        const reveal = reduced ? smooth(t, 0, end) : smooth(t, 1.95, 2.4);
        set("enter", 1); set("door", 1); set("closed", 0); set("room", 0); set("lock", 0); set("key-opacity", 0); set("swing", 1); set("light", 1);
        set("bloom", reduced ? 0 : smooth(t, 1.7, 2.15) * (1 - smooth(t, 2.25, 2.9)));
        set("dest", reveal);
        set("dest-scale", 1.065 + .12 * (1 - smooth(t, 1.95, end)));
        set("depth", Math.pow(zoom / DOOR_ZOOM, -.3));
      }
      const walk = mode === "still" || reduced ? 0 : Math.sin(t * Math.PI * 2 * 1.1) * 2.2;
      const s = k0 * (reduced && mode !== "still" ? (mode === "enter" ? DOOR_ZOOM : 1) : zoom);
      const gx = mix(sx + k0 * cx, W / 2, z), gy = mix(sy + k0 * cy, H / 2, z) + walk;
      // Keep the visible area inside the room canvas, then (once the room is gone) inside the door shot.
      const [bx0, by0, bx1, by1] = [mix(0, DOOR_BOUNDS[0], onDoor), mix(0, DOOR_BOUNDS[1], onDoor), mix(CW, DOOR_BOUNDS[2], onDoor), mix(CH, DOOR_BOUNDS[3], onDoor)];
      const tx = Math.min(-s * bx0, Math.max(W - s * bx1, gx - s * cx));
      const ty = Math.min(-s * by0, Math.max(H - s * by1, gy - s * cy));
      if (plate.current) plate.current.style.transform = `translate3d(${tx}px,${ty}px,0) scale(${s})`;
    }
    if (mode === "still") {
      frame(0);
      const onResize = () => frame(0);
      window.addEventListener("resize", onResize);
      return () => window.removeEventListener("resize", onResize);
    }
    function draw(now: number) {
      if (!paused.current && !document.hidden && previous) elapsed += Math.min(80, now - previous) / 1000;
      previous = now;
      if (reduced) elapsed = Math.max(elapsed, mode === "exit" ? RELEASE - .02 : end * .6);
      if (skip.current) elapsed = end;
      let ok = true;
      if (mode === "exit") {
        ok = approved();
        if (!ok) elapsed = Math.min(elapsed, RELEASE - .02); // hold on the turned key until the server confirms
        const locked = !ok && elapsed >= RELEASE - .02;
        if (locked && !attempted.current) { attempted.current = true; unlock(); }
        if (locked !== holding) { holding = locked; setWaiting(locked); }
      }
      frame(elapsed);
      while (nextCue < cues.length && cues[nextCue][0] <= elapsed) {
        const cue = cues[nextCue++][1];
        if (!reduced && !skip.current) audioService.playSfx(cue);
      }
      if (ok && elapsed >= end) { done.current = true; finish(); return; }
      raf = requestAnimationFrame(draw);
    }
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [mode, ready, reduced]);

  const [lx, ly, lw, lh] = D.lockCrop;
  const [kx, ky] = D.keyhole;
  return <div ref={root} className={styles.stage} data-mode={mode} tabIndex={mode === "still" ? undefined : -1}
    role={mode === "still" ? undefined : "dialog"} aria-modal={mode === "still" ? undefined : true}
    aria-hidden={mode === "still" ? true : undefined}
    aria-label={mode === "exit" ? "Unlocking the Library door" : mode === "enter" ? "Entering the Forbidden Corridor" : undefined}>
    <div ref={plate} className={styles.plate} style={{ width: CW, height: CH, visibility: ready ? "visible" : "hidden" }}>
      <div className={styles.room}>
        <div className={styles.layer} style={{ backgroundImage: `url("${D.room}")` }} />
        <LibraryDoorInRoom />
      </div>
      <div className={styles.door} style={{ left: OX, top: OY, width: CW, height: CH, scale: String(K) }}>
        <div className={styles.beyond} style={{ backgroundImage: `url("${D.beyond}")`, maskImage: `url("${D.mask}")`,
          transformOrigin: `${AX + AW / 2}px ${AY + AH * .55}px` }} />
        <i className={styles.warm} style={{ left: AX + AW / 2, top: AY + AH * .62 }} />
        <div className={styles.leaves} style={{ perspectiveOrigin: `${D.keyhole[0]}px ${AY + AH / 2}px` }}>
          <div className={styles.leaf} data-side="left" style={{ backgroundImage: `url("${D.left}")`, transformOrigin: `${D.hinges[0]}px 50%` }} />
          <div className={styles.leaf} data-side="right" style={{ backgroundImage: `url("${D.right}")`, transformOrigin: `${D.hinges[1]}px 50%` }} />
        </div>
        <div className={styles.layer} style={{ backgroundImage: `url("${D.frame}")` }} />
        <div className={`${styles.layer} ${styles.closed}`} style={{ backgroundImage: `url("${D.closed}")` }} />
        <div className={styles.lock} style={{ left: lx, top: ly, width: lw, height: lh, backgroundImage: `url("${D.lock}")` }} />
        <i className={styles.release} style={{ left: kx, top: ky }} />
        <div className={styles.keyMask} style={{ clipPath: `inset(-300px ${CW - kx - 2}px -300px -300px)` }}>
          <div className={styles.keyAxis} style={{ left: kx - KEY_TIP, top: ky - KEY_AXIS, width: KEY_W, height: KEY_H,
            transformOrigin: `${KEY_TIP}px ${KEY_AXIS}px` }}>
            <div className={styles.key} style={{ backgroundImage: `url("${D.key}")`, transformOrigin: `50% ${KEY_AXIS / KEY_H * 100}%` }} />
          </div>
        </div>
      </div>
    </div>
    {mode !== "still" && <>
      <div className={styles.fog} aria-hidden="true" />
      <div className={styles.vignette} aria-hidden="true" />
      {mode === "enter" && <><i className={styles.bloom} aria-hidden="true" />
        <div className={styles.dest} aria-hidden="true" style={{ backgroundImage: `url("${D.corridor}")` }} /></>}
      {validation && waiting && <div className={styles.status}>
        <p role="status">{validation.error ?? "Confirming your escape…"}</p>
        {validation.error && <button type="button" onClick={validation.onRetry}>Retry confirmation</button>}
      </div>}
      <div className={styles.controls}>
        <button type="button" onClick={() => { paused.current = !paused.current; setPauseLabel(paused.current); }}>{pauseLabel ? "Resume" : "Pause"}</button>
        <button type="button" onClick={() => { skip.current = true; }}>Skip animation</button>
      </div>
    </>}
  </div>;
}
