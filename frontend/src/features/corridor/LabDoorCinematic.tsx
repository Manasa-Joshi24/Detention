"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { DoorCanvas, preloadPassage } from "@/components/animations/DoorTransition";
import { DOOR_TRANSITIONS, LAB_DOOR } from "@/data/doorTransitions";
import { audioService } from "@/services";
import type { AudioCue } from "@/services/audio";
import styles from "./LabDoorCinematic.module.css";

const [CW, CH] = LAB_DOOR.layers.canvas;
const [KX, KY] = LAB_DOOR.keyhole;
const [LX, LY, LW, LH] = LAB_DOOR.lockCrop;
const KEY_W = 190; // canvas px; key art is 530 x 296 with its tip at 0.898 and shaft axis at 0.5
const KEY_H = KEY_W * 296 / 530;
const TIP = 0.898 * KEY_W;
const END = 8.2;
const CUES: [number, AudioCue][] = [[.45,"step"],[.95,"step"],[1.45,"step"],[1.95,"step"],[3.55,"key"],[4.25,"stamp"],[4.5,"rotate"],[5,"unlock"],[6.05,"libraryDoor"],[7.1,"step"]];
const sources = [LAB_DOOR.approach, LAB_DOOR.closed, LAB_DOOR.lock, LAB_DOOR.key];

const smooth = (t: number, a: number, b: number) => {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
const mix = (a: number, b: number, p: number) => a + (b - a) * p;

/**
 * Corridor -> Laboratory unlock: maze fades to the corridor approach, the camera dollies to the
 * single hinged lab door, closes in on the lock, the Security Key slides in teeth-down (shaft masked
 * behind the lock), turns, the lock releases and the door swings open on its left hinge. The lab is
 * only ever visible through the doorway. Ends on the exact framing of the score-screen backdrop.
 */
export function LabDoorCinematic({ reduced, onDone, status }: { reduced: boolean; onDone: () => void; status?: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const plate = useRef<HTMLDivElement>(null);
  const approachPlate = useRef<HTMLDivElement>(null);
  const done = useRef(false);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(0);

  useEffect(() => {
    let live = true;
    void Promise.all([
      preloadPassage(DOOR_TRANSITIONS["3-4"]),
      ...sources.map(src => { const im = new Image(); im.src = src; return im.decode().catch(() => undefined); }),
    ]).then(() => { if (live) setReady(true); });
    return () => { live = false; };
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!el || !ready || done.current) return;
    const host: HTMLDivElement = el;
    let raf = 0, start = 0, nextCue = 0;
    const set = (k: string, v: number | string) => host.style.setProperty("--" + k, String(v));
    function draw(now: number) {
      if (!start) start = now;
      const t = reduced ? END : Math.min(END, (now - start) / 1000);
      const W = host.clientWidth, H = host.clientHeight;
      const k0 = Math.max(W / CW, H / CH);
      // Camera: a zoom around a canvas point, always clamped so the canvas covers the viewport.
      const dolly = smooth(t, .2, 2.2), lockIn = smooth(t, 2.45, 3.35), back = smooth(t, 5.15, 6.1), settle = smooth(t, 7.2, 8.1);
      // Two cameras: the corridor shot dollies toward the far door while the door shot (same plate
      // as every door layer) picks up the forward motion underneath the crossfade.
      const arrive = smooth(t, 1.5, 2.6);
      let zoom = mix(mix(.97, 1.08, arrive), 2.55, lockIn);
      let cx = mix(875, KX, lockIn), cy = mix(439, KY, lockIn);
      zoom = mix(zoom, 1.1, back); cx = mix(cx, 875, back); cy = mix(cy, 439, back);
      zoom = Math.max(1, mix(zoom, 1, settle)); cx = mix(cx, CW / 2, settle); cy = mix(cy, CH / 2, settle);
      const place = (el: HTMLDivElement | null, z: number, px: number, py: number) => {
        if (!el) return;
        const sc = k0 * z;
        const tx = Math.min(0, Math.max(W - sc * CW, W / 2 - sc * px));
        const ty = Math.min(0, Math.max(H - sc * CH, H / 2 - sc * py));
        el.style.transform = `translate3d(${tx}px,${ty}px,0) scale(${sc})`;
      };
      const bob = Math.sin(t * Math.PI * 2 * 1.05) * 3 * smooth(t, .2, .6);
      place(plate.current, zoom, cx, cy);
      place(approachPlate.current, mix(1, 2.4, dolly), mix(CW / 2, LAB_DOOR.farDoor[0], dolly), mix(CH / 2, LAB_DOOR.farDoor[1], dolly) + bob);

      set("enter", smooth(t, 0, .45));
      set("approach", 1 - smooth(t, 1.55, 2.15));
      set("travel-blur", (smooth(t, 1.2, 1.8) * (1 - smooth(t, 1.9, 2.3)) * 3) + "px");
      set("closed", 1 - smooth(t, 5.7, 5.9)); // door-closed and layered door are pixel-identical while shut
      set("lock", smooth(t, 2.95, 3.35) * (1 - smooth(t, 5.15, 5.5)));
      // Key: slides in along the shaft, tip hidden behind the lock, then turns a quarter.
      const enter = smooth(t, 3.35, 4.25);
      set("key-opacity", smooth(t, 3.3, 3.55) * (1 - smooth(t, 5.25, 5.6)));
      set("key-x", mix(-125, 34, enter) + "px");
      set("key-tilt", mix(-7, 0, enter) + "deg");
      set("key-turn", smooth(t, 4.45, 4.95) * 78 + "deg");
      set("release", smooth(t, 4.95, 5.15) * (1 - smooth(t, 5.4, 6.2)));
      const swing = smooth(t, 6.0, 7.45);
      setOpen(prev => { const next = swing * LAB_DOOR.layers.openDeg; return Math.abs(next - prev) > .05 ? next : prev; });
      set("spill", swing);
      set("fog", .35 + smooth(t, 5.8, 7.4) * .5);
      if (!reduced) while (nextCue < CUES.length && CUES[nextCue][0] <= t) audioService.playSfx(CUES[nextCue++][1]);
      if (t >= END) { done.current = true; onDone(); }
      else raf = requestAnimationFrame(draw);
    }
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [ready, reduced, onDone]);

  return <section ref={root} className={styles.stage} data-testid="hunt-escape" aria-label="Unlocking the Laboratory door">
    <div ref={plate} className={styles.plate} style={{ width: CW, height: CH, visibility: ready ? "visible" : "hidden" }} aria-hidden="true">
      <DoorCanvas layers={LAB_DOOR.layers} open={open} glow />
      <i className={styles.spill} />
      <div className={styles.shot} data-shot="closed" style={{ backgroundImage: `url("${LAB_DOOR.closed}")` }} />
      <div className={styles.lockShot} style={{ left: LX, top: LY, width: LW, height: LH, backgroundImage: `url("${LAB_DOOR.lock}")` }} />
      <i className={styles.release} style={{ left: KX, top: KY }} />
      <div className={styles.keyMask} style={{ clipPath: `inset(-200px ${CW - KX - 3}px -200px -200px)` }}>
        <div className={styles.keyAxis} style={{ left: KX - TIP, top: KY - KEY_H / 2, width: KEY_W, height: KEY_H }}>
          <div className={styles.key} style={{ backgroundImage: `url("${LAB_DOOR.key}")` }} />
        </div>
      </div>
    </div>
    <div ref={approachPlate} className={styles.plate} style={{ width: CW, height: CH, visibility: ready ? "visible" : "hidden" }} aria-hidden="true">
      <div className={styles.shot} data-shot="approach" style={{ backgroundImage: `url("${LAB_DOOR.approach}")` }} />
    </div>
    <div className={styles.fog} aria-hidden="true" />
    <div className={styles.vignette} aria-hidden="true" />
    {status && <div className={styles.status} role="status">{status}</div>}
  </section>;
}
