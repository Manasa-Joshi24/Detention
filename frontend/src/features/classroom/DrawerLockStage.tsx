"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { animate, motion, useMotionValue } from "motion/react";
import { ChevronDown, ChevronUp, KeyRound, Lightbulb, LockOpen } from "lucide-react";
import styles from "./DrawerLockStage.module.css";

const asset = (name: string) => `/images/classroom/assets/${name}`;

/** Rig geometry, in the native pixel space of drawer-closed.png (730×562). */
const RIG_W = 730;
const RIG_H = 562;
/** Drawer front rectangle measured in drawer-closed.png. */
const FRONT = { x: 112, y: 200, w: 504, h: 262 } as const;
/** How deep the drawer box is, and how far it slides out. */
const DRAWER_DEPTH = 320;
const DRAWER_TRAVEL = 280;
/** Lock plate (combination-lock.png is square) mounted over the drawer front. */
const PLATE = { size: 330, cx: 364, cy: 318 } as const;
/** Wheel windows measured in combination-lock.png, as fractions of the plate. */
const WHEEL_LEFT = [0.195, 0.367, 0.522, 0.674] as const;
const WHEEL_TOP = 0.375;
const WHEEL_W = 0.128;
const WHEEL_H = 0.247;
const FACE_ANGLE = 36;

/** Unlock choreography (ms), matching the brief. */
const UNLOCK_TIMELINE = [0, 250, 500, 850, 1200] as const;
const UNLOCK_TOTAL = 1500;

export interface StageActionResult {
  ok: boolean;
  message?: string;
}

type SfxCue = "rotate" | "unlock" | "drawer" | "key" | "error" | "hint";

export interface DrawerLockStageProps {
  lockDigits: readonly number[];
  drawerUnlocked: boolean;
  drawerOpened: boolean;
  keyCollected: boolean;
  canSubmit: boolean;
  disableMotion: boolean;
  /** Step a wheel by ±1 from the store's latest value (never a stale prop). */
  onRotate: (index: number, delta: 1 | -1) => void;
  onSubmitLock: () => StageActionResult | Promise<StageActionResult>;
  onHint: () => void;
  onOpenDrawer: () => StageActionResult;
  onCollectKey: () => StageActionResult | Promise<StageActionResult>;
  getInventoryRect: () => DOMRect | null;
  onKeyArrived: () => void;
  playSfx: (cue: SfxCue) => void;
}

function useFit(ref: React.RefObject<HTMLDivElement | null>) {
  const [box, setBox] = useState({ w: 760, h: 560 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return box;
}

export function DrawerLockStage(props: DrawerLockStageProps) {
  const {
    lockDigits,
    drawerUnlocked,
    drawerOpened,
    keyCollected,
    canSubmit,
    disableMotion,
    onRotate,
    onSubmitLock,
    onHint,
    onOpenDrawer,
    onCollectKey,
    getInventoryRect,
    onKeyArrived,
    playSfx,
  } = props;

  const stageRef = useRef<HTMLDivElement | null>(null);
  const keyRef = useRef<HTMLButtonElement | null>(null);
  const busyRef = useRef(false);
  const openRequestedRef = useRef(false);
  const collectLockRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const box = useFit(stageRef);

  /** null = idle; 0..5 = unlock choreography stage. */
  const [unlockStage, setUnlockStage] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [keyReady, setKeyReady] = useState(drawerOpened);
  const [flight, setFlight] = useState<null | { from: DOMRect; stage: "lift" | "hold" | "fly" }>(null);
  const [status, setStatus] = useState("");
  const plateX = useMotionValue(0);

  const later = useCallback((fn: () => void, ms: number) => {
    timersRef.current.push(window.setTimeout(fn, ms));
  }, []);
  useEffect(() => () => timersRef.current.forEach((t) => window.clearTimeout(t)), []);

  const unlocking = unlockStage !== null;
  const showLock = !drawerUnlocked || unlocking;
  const lockInteractive = !drawerUnlocked && !unlocking && !submitting;

  // Request the existing open-drawer action once the lock is gone (also on revisit).
  useEffect(() => {
    if (!drawerUnlocked || drawerOpened || unlocking || openRequestedRef.current) return;
    const timer = window.setTimeout(() => {
      openRequestedRef.current = true;
      const result = onOpenDrawer();
      if (!result.ok) openRequestedRef.current = false;
    }, disableMotion ? 0 : 380);
    return () => window.clearTimeout(timer);
  }, [drawerUnlocked, drawerOpened, unlocking, onOpenDrawer, disableMotion]);

  // Drawer slide (~1050ms): sound at start, key becomes interactive at the end.
  useEffect(() => {
    if (!drawerOpened || keyReady) return;
    if (!disableMotion) playSfx("drawer");
    const timer = window.setTimeout(() => {
      setKeyReady(true);
      setStatus("An antique key lies inside the drawer.");
    }, disableMotion ? 0 : 1100);
    return () => window.clearTimeout(timer);
  }, [drawerOpened, keyReady, disableMotion, playSfx]);

  const rotate = useCallback(
    (index: number, delta: 1 | -1) => {
      if (!lockInteractive) return;
      onRotate(index, delta);
      playSfx("rotate");
    },
    [lockInteractive, onRotate, playSfx],
  );

  const submit = async () => {
    if (busyRef.current || !lockInteractive || !canSubmit) return;
    busyRef.current = true;
    setSubmitting(true);
    let result: StageActionResult;
    try {
      result = await onSubmitLock();
    } catch (error) {
      result = { ok: false, message: error instanceof Error ? error.message : "The lock jammed." };
    }
    setSubmitting(false);
    if (!result.ok) {
      busyRef.current = false;
      setStatus("Incorrect combination. The wheels refuse to yield.");
      if (!disableMotion) {
        animate(plateX, [0, -7, 6, -4, 3, -1, 0], { duration: 0.42, ease: "easeOut" });
      }
      return;
    }
    // Success confirmed by the existing validation action: play the release.
    setStatus("The mechanism releases.");
    if (disableMotion) {
      setUnlockStage(null);
      busyRef.current = false;
      playSfx("unlock");
      return;
    }
    UNLOCK_TIMELINE.forEach((t, i) => later(() => setUnlockStage(i), t));
    later(() => playSfx("unlock"), 520);
    later(() => {
      setUnlockStage(null);
      busyRef.current = false;
    }, UNLOCK_TOTAL);
    setUnlockStage(0);
  };

  const collect = async () => {
    if (collectLockRef.current || !keyReady || keyCollected) return;
    collectLockRef.current = true;
    const from = keyRef.current?.getBoundingClientRect() ?? null;
    let result: StageActionResult;
    try {
      result = await onCollectKey();
    } catch (error) {
      result = { ok: false, message: error instanceof Error ? error.message : "The key would not budge." };
    }
    if (!result.ok) {
      collectLockRef.current = false;
      setStatus(result.message ?? "The key would not budge. Try again.");
      playSfx("error");
      return;
    }
    playSfx("key");
    setStatus("Classroom key acquired.");
    if (disableMotion || !from) {
      onKeyArrived();
      return;
    }
    setFlight({ from, stage: "lift" });
  };

  // Camera framing: close on the lock, then reframe to the whole drawer.
  const fit = Math.min(box.w / (RIG_W + 30), box.h / (RIG_H + 70));
  const lockScreen = Math.min(box.w * 0.98, box.h * 0.98, 540);
  const camLock = lockScreen / (PLATE.size * fit);
  const framingLock = showLock && (unlockStage === null || unlockStage < 4);
  const cam = framingLock ? camLock : 0.7;
  const ty = framingLock ? -(PLATE.cy - RIG_H / 2) * fit * cam : -95 * fit;
  const s = fit * cam;
  const cameraTransform = `translate(-50%, -50%) translate3d(0px, ${ty}px, 0) scale3d(${s}, ${s}, ${s})`;

  const open = drawerOpened;
  const keyVisible = drawerOpened && !keyCollected && !flight;

  return (
    <div className={styles.root} data-reduced={disableMotion}>
      <p className={styles.instruction} aria-live="polite">
        {showLock
          ? canSubmit
            ? "Follow the Lock Order in your journal. Turn each wheel, then press Unlock."
            : "Join the torn fragments in your journal to reveal the Lock Order."
          : keyCollected
            ? "The drawer is empty. The key is in your satchel."
            : keyReady
              ? "An antique key lies inside the drawer."
              : "The drawer slides open on stiff wooden runners…"}
      </p>

      <div ref={stageRef} className={styles.stage} data-testid="drawer-stage">
        <div
          className={styles.camera}
          style={{ width: RIG_W, height: RIG_H, transform: cameraTransform }}
          data-framing={framingLock ? "lock" : "drawer"}
        >
          {/* Static desk plate. */}
          <div className={styles.desk} style={{ backgroundImage: `url(${asset("drawer-closed.png")})` }} />
          {/* Contact shadow cast by the drawer onto the plinth. */}
          <div
            className={styles.contactShadow}
            data-open={open}
            style={{ left: FRONT.x - 10, top: FRONT.y + FRONT.h - 30, width: FRONT.w + 20 }}
          />
          {/* Interior cavity revealed as the drawer leaves its opening. */}
          <div
            className={styles.cavity}
            style={{ left: FRONT.x, top: FRONT.y, width: FRONT.w, height: FRONT.h }}
          />

          {/* Movable drawer box: front, top edge, sides, floor, back. */}
          <div
            className={styles.drawerBox}
            data-open={open}
            style={{
              left: FRONT.x,
              top: FRONT.y,
              width: FRONT.w,
              height: FRONT.h,
              ["--travel" as string]: `${DRAWER_TRAVEL}px`,
              ["--depth" as string]: `${DRAWER_DEPTH}px`,
            }}
          >
            <div className={`${styles.face} ${styles.side} ${styles.sideLeft}`} />
            <div className={`${styles.face} ${styles.side} ${styles.sideRight}`} />
            <div className={`${styles.face} ${styles.back}`} />
            <div className={`${styles.face} ${styles.floor}`}>
              <div className={styles.floorShade} />
              {(keyVisible || (drawerOpened && !keyCollected)) && (
                <button
                  ref={keyRef}
                  type="button"
                  className={styles.keyInDrawer}
                  data-ready={keyReady}
                  data-hidden={!keyVisible}
                  aria-label="Collect the antique classroom key"
                  tabIndex={keyReady && keyVisible ? 0 : -1}
                  disabled={!keyReady || !keyVisible}
                  onClick={collect}
                >
                  <span className={styles.keyShadow} aria-hidden="true" />
                  <span
                    className={styles.keyImage}
                    style={{ backgroundImage: `url(${asset("classroom-key.png")})` }}
                    aria-hidden="true"
                  />
                </button>
              )}
            </div>
            <div className={`${styles.face} ${styles.frontTop}`} />
            <div
              className={`${styles.face} ${styles.front}`}
              style={{
                backgroundImage: `url(${asset("drawer-closed.png")})`,
                backgroundPosition: `-${FRONT.x}px -${FRONT.y}px`,
                backgroundSize: `${RIG_W}px ${RIG_H}px`,
              }}
            >
              <div className={styles.frontLight} />
            </div>
          </div>

          {/* Antique owl lock, mounted across the drawer front and desk rail. */}
          {showLock && (
            <motion.div
              className={styles.plate}
              data-stage={unlockStage ?? -1}
              data-testid="antique-lock"
              style={{
                x: plateX,
                left: PLATE.cx - PLATE.size / 2,
                top: PLATE.cy - PLATE.size / 2,
                width: PLATE.size,
                height: PLATE.size,
              }}
            >
              <div className={styles.plateBody}>
                <div className={styles.latch} aria-hidden="true" />
                <div
                  className={styles.plateImage}
                  style={{ backgroundImage: `url(${asset("combination-lock.png")})` }}
                />
                <div
                  className={styles.sheen}
                  style={{
                    WebkitMaskImage: `url(${asset("combination-lock.png")})`,
                    maskImage: `url(${asset("combination-lock.png")})`,
                  }}
                  aria-hidden="true"
                />
                <div role="group" aria-label="Four-wheel combination lock">
                  {lockDigits.map((digit, index) => (
                    <Wheel
                      key={index}
                      index={index}
                      digit={digit}
                      interactive={lockInteractive}
                      disableMotion={disableMotion}
                      onStep={(delta) => rotate(index, delta)}
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>

      <div className={styles.controls}>
        {showLock ? (
          <>
            <button
              type="button"
              className={styles.unlockBtn}
              disabled={!canSubmit || !lockInteractive}
              aria-busy={submitting}
              onClick={submit}
            >
              <LockOpen size={16} aria-hidden="true" />
              Unlock
            </button>
            <button
              type="button"
              className={styles.hintBtn}
              disabled={!lockInteractive}
              onClick={onHint}
            >
              <Lightbulb size={14} aria-hidden="true" />
              Hint −5
            </button>
          </>
        ) : drawerOpened && !keyCollected ? (
          <button
            type="button"
            data-testid="hotspot-key"
            className={styles.collectBtn}
            disabled={!keyReady || Boolean(flight)}
            onClick={collect}
          >
            <KeyRound size={16} aria-hidden="true" />
            Collect Key
          </button>
        ) : null}
      </div>
      <p className="sr-only" aria-live="assertive">{status}</p>

      {flight &&
        typeof document !== "undefined" &&
        createPortal(
          <KeyFlight
            from={flight.from}
            stage={flight.stage}
            getTarget={getInventoryRect}
            onStage={(stage) => setFlight((f) => (f ? { ...f, stage } : f))}
            onDone={() => {
              setFlight(null);
              onKeyArrived();
            }}
          />,
          document.body,
        )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Physical cylinder wheel                                             */
/* ------------------------------------------------------------------ */

function Wheel({
  index,
  digit,
  interactive,
  disableMotion,
  onStep,
}: {
  index: number;
  digit: number;
  interactive: boolean;
  disableMotion: boolean;
  onStep: (delta: 1 | -1) => void;
}) {
  const angle = useMotionValue(digit * FACE_ANGLE);
  const prevDigit = useRef(digit);
  const lastWheelAt = useRef(0);
  const swipe = useRef<{ id: number; y: number } | null>(null);

  // Rotate along the shortest path so 9 → 0 keeps turning forward.
  useEffect(() => {
    const prev = prevDigit.current;
    if (prev === digit) return;
    const delta = ((digit - prev + 15) % 10) - 5;
    prevDigit.current = digit;
    const target = angle.get() + delta * FACE_ANGLE;
    if (disableMotion) angle.jump(target);
    else animate(angle, target, { type: "spring", stiffness: 420, damping: 24, mass: 0.7 });
  }, [digit, angle, disableMotion]);

  const radius = 50;

  return (
    <div
      className={styles.wheelSlot}
      style={{
        left: `${WHEEL_LEFT[index] * 100}%`,
        top: `${(WHEEL_TOP - 0.07) * 100}%`,
        width: `${WHEEL_W * 100}%`,
        height: `${(WHEEL_H + 0.14) * 100}%`,
      }}
    >
      <button
        type="button"
        className={styles.wheelArrow}
        aria-label={`Increase wheel ${index + 1}`}
        disabled={!interactive}
        onClick={() => onStep(1)}
      >
        <ChevronUp size={18} strokeWidth={2.6} aria-hidden="true" />
      </button>
      <div
        className={styles.wheelWindow}
        role="spinbutton"
        tabIndex={interactive ? 0 : -1}
        aria-label={`Wheel ${index + 1}`}
        aria-valuemin={0}
        aria-valuemax={9}
        aria-valuenow={digit}
        aria-disabled={!interactive}
        data-testid={`lock-wheel-${index + 1}`}
        onKeyDown={(event) => {
          if (!interactive) return;
          if (event.key === "ArrowUp" || event.key === "ArrowDown") {
            event.preventDefault();
            if (event.repeat) return;
            onStep(event.key === "ArrowUp" ? 1 : -1);
          } else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
            event.preventDefault();
            const group = event.currentTarget.closest("[role=group]");
            const wheels = group ? Array.from(group.querySelectorAll<HTMLElement>("[role=spinbutton]")) : [];
            const next = wheels[index + (event.key === "ArrowRight" ? 1 : -1)];
            next?.focus();
          }
        }}
        onWheel={(event) => {
          if (!interactive) return;
          const now = performance.now();
          if (now - lastWheelAt.current < 160 || Math.abs(event.deltaY) < 4) return;
          lastWheelAt.current = now;
          onStep(event.deltaY < 0 ? 1 : -1);
        }}
        onPointerDown={(event) => {
          if (!interactive || event.pointerType === "mouse") return;
          swipe.current = { id: event.pointerId, y: event.clientY };
          try {
            event.currentTarget.setPointerCapture(event.pointerId);
          } catch {
            /* Capture is best-effort; swipes still work while over the wheel. */
          }
        }}
        onPointerMove={(event) => {
          const s = swipe.current;
          if (!s || s.id !== event.pointerId) return;
          const dy = event.clientY - s.y;
          if (Math.abs(dy) >= 26) {
            // Swiping up rolls the next number up into the window.
            onStep(dy < 0 ? 1 : -1);
            s.y = event.clientY;
          }
        }}
        onPointerUp={() => (swipe.current = null)}
        onPointerCancel={() => (swipe.current = null)}
      >
        <div className={styles.wheelPerspective}>
          <motion.div className={styles.cylinder} style={{ rotateX: angle }}>
            {Array.from({ length: 10 }, (_, n) => (
              <div
                key={n}
                className={styles.wheelFace}
                style={{ transform: `rotateX(${-n * FACE_ANGLE}deg) translateZ(${radius}px)` }}
              >
                <span>{n}</span>
              </div>
            ))}
          </motion.div>
        </div>
        <div className={styles.wheelShade} aria-hidden="true" />
      </div>
      <button
        type="button"
        className={styles.wheelArrow}
        aria-label={`Decrease wheel ${index + 1}`}
        disabled={!interactive}
        onClick={() => onStep(-1)}
      >
        <ChevronDown size={18} strokeWidth={2.6} aria-hidden="true" />
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Key lift → camera → inventory flight (portal, viewport coordinates) */
/* ------------------------------------------------------------------ */

function KeyFlight({
  from,
  stage,
  getTarget,
  onStage,
  onDone,
}: {
  from: DOMRect;
  stage: "lift" | "hold" | "fly";
  getTarget: () => DOMRect | null;
  onStage: (stage: "lift" | "hold" | "fly") => void;
  onDone: () => void;
}) {
  const KEY_H = 150;
  const KEY_W = KEY_H * (479 / 880);
  const startX = from.left + from.width / 2 - KEY_W / 2;
  const startY = from.top + from.height / 2 - KEY_H / 2;
  const centerX = window.innerWidth / 2 - KEY_W / 2;
  const centerY = window.innerHeight / 2 - KEY_H / 2 - 20;
  const target = stage === "fly" ? getTarget() : null;
  const endX = target ? target.left + target.width / 2 - KEY_W / 2 : 24;
  const endY = target ? target.top + target.height / 2 - KEY_H / 2 : 24;

  useEffect(() => {
    if (stage !== "hold") return;
    const t = window.setTimeout(() => onStage("fly"), 520);
    return () => window.clearTimeout(t);
  }, [stage, onStage]);

  return (
    <div className={styles.flightLayer} aria-hidden="true">
      <motion.div
        className={styles.flightKey}
        style={{ width: KEY_W, height: KEY_H, backgroundImage: `url(${asset("classroom-key.png")})`, transformPerspective: 700 }}
        initial={{ x: startX, y: startY, scale: 0.55, rotateZ: 68, rotateY: 0, rotateX: 55, opacity: 1 }}
        animate={
          stage === "fly"
            ? { x: endX, y: endY, scale: 0.22, rotateY: 720, rotateZ: 0, rotateX: 0, opacity: 0.35 }
            : { x: centerX, y: centerY, scale: 1.45, rotateY: 360, rotateZ: -8, rotateX: 0, opacity: 1 }
        }
        transition={
          stage === "fly"
            ? { duration: 0.62, ease: [0.5, 0, 0.75, 0.4] }
            : { duration: 0.9, ease: [0.2, 0.8, 0.25, 1] }
        }
        onAnimationComplete={() => {
          if (stage === "lift") onStage("hold");
          else if (stage === "fly") onDone();
        }}
      />
      {stage !== "fly" && (
        <motion.p
          className={styles.acquired}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.3 }}
        >
          Classroom Key Acquired
        </motion.p>
      )}
    </div>
  );
}
