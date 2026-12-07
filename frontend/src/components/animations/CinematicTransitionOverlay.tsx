"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  type CSSProperties,
} from "react";

export type CinematicDirection = "forward" | "reverse";

export interface CinematicTransitionHandle {
  skip: () => void;
}

export interface CinematicTransitionOverlayProps {
  direction: CinematicDirection;
  reducedMotion?: boolean;
  destinationReady: boolean;
  onNavigate: () => void;
  onComplete: () => void;
}

/** Full-resolution entrance frames, preloaded and decoded by the provider. */
export const CINEMATIC_IMAGE_SOURCES = [
  "/images/intro-01.jpeg",
  "/images/intro-02.png",
  "/images/intro-03.png",
  "/images/intro-04.png",
  "/images/intro-05.png",
] as const;

const PLAYBACK_DURATION_MS = 3000;

/**
 * Normalized focus point for the entrance in every frame.
 * Keeping these pinned to the same screen point prevents the doorway
 * from jumping between images during the overlapping crossfades.
 */
const FRAMES = [
  // Optical landmarks measured on the uncropped artwork. During each dissolve
  // the outgoing door grows to roughly the size of the incoming door.
  { x: .556, y: .621, begin: 0,    end: .35, entryZoom: 1.03 },
  { x: .500, y: .578, begin: .19,  end: .56, entryZoom: 1.10 },
  { x: .499, y: .493, begin: .405, end: .73, entryZoom: 1.12 },
  { x: .498, y: .526, begin: .555, end: .92, entryZoom: 1.09 },
  { x: .507, y: .550, begin: .75,  end: 1,   entryZoom: 1.08 },
] as const;

// Travel in log magnification so every exposure shares the same apparent
// velocity throughout a dissolve. Ease up from rest as the menu disappears.
function cameraDistance(t: number) {
  return 3.65 * (t + .055 * Math.expm1(-t / .055)) - .75 * t * t;
}

function progress(t: number, from: number, to: number) {
  return Math.max(0, Math.min(1, (t - from) / (to - from)));
}

function smoothstep(value: number): number {
  const clamped = Math.min(1, Math.max(0, value));
  return clamped * clamped * (3 - 2 * clamped);
}

export const CinematicTransitionOverlay = forwardRef<
  CinematicTransitionHandle,
  CinematicTransitionOverlayProps
>(function CinematicTransitionOverlay(
  { direction, reducedMotion = false, destinationReady, onNavigate, onComplete },
  ref,
) {
  const rootRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<HTMLDivElement>(null);
  const layerRefs = useRef<Array<HTMLDivElement | null>>([]);
  const mistRef = useRef<HTMLDivElement>(null);
  const blackRef = useRef<HTMLDivElement>(null);
  const lightRef = useRef<HTMLDivElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);

  const homeReady = useRef(destinationReady);
  useEffect(() => { homeReady.current = destinationReady; }, [destinationReady]);

  const controlsRef = useRef<{
    renderAt: (t: number) => void;
    finish: () => void;
  } | null>(null);

  useImperativeHandle(
    ref,
    () => ({
      skip: () => {
        const controls = controlsRef.current;
        if (!controls) return;
        controls.renderAt(1);
        controls.finish();
      },
    }),
    [],
  );

  useEffect(() => {
    let frameId = 0;
    let completed = false;
    let cancelled = false;


    const root = rootRef.current;

    const finish = () => {
      if (completed || cancelled) return;
      completed = true;
      window.cancelAnimationFrame(frameId);

      onComplete();
    };

    const exterior = document.querySelector('[data-testid="cinematic-welcome-backdrop"] img');
    const departure = direction === "forward" ? exterior?.getBoundingClientRect() : undefined;
    const entryMagnification = FRAMES.map(frame => Math.exp(cameraDistance(frame.begin)));
    const duration = reducedMotion ? 300 : PLAYBACK_DURATION_MS;
    const renderAt = (elapsed: number) => {
      const forward = direction === "forward";
      const t = forward ? elapsed : 1 - elapsed;
      if (root) root.style.opacity = String(smoothstep(progress(elapsed, 0, reducedMotion ? .8 : .075)));
      if (reducedMotion) return;

      const w = window.innerWidth;
      const h = window.innerHeight;
      const magnification = Math.exp(cameraDistance(t));
      FRAMES.forEach((frame, i) => {
        const layer = layerRefs.current[i];
        if (!layer) return;
        const ratio = i === 0 ? 1600 / 900 : 1672 / 941;
        const baseWidth = Math.max(w, h * ratio);
        const framing = smoothstep(progress(t, 0, .22));
        const atDeparture = i === 0 && departure && !reducedMotion;
        const startZoom = atDeparture ? departure.height / h : frame.entryZoom;
        const zoom = startZoom * magnification / entryMagnification[i];
        const width = baseWidth * zoom;
        const height = width / ratio;
        const alignment = i === 0 ? framing : 1;
        const offset = (desired: number, spare: number) =>
          Math.max(-spare, Math.min(spare, desired)) * alignment;
        const initialX = atDeparture ? departure.left + departure.width / 2 - w / 2 : 0;
        const initialY = atDeparture ? departure.top + departure.height / 2 - h / 2 : 0;
        const x = offset((.5 - frame.x) * width, (width - w) / 2 - 2) + initialX * (1 - framing);
        const y = offset(h * .04 + (.5 - frame.y) * height, (height - h) / 2 - 2) + initialY * (1 - framing);
        layer.style.transform = `translate(-50%, -50%) translate3d(${x}px, ${y}px, 0) scale(${zoom})`;
        // An opaque lower layer prevents a dip to black between exposures.
        layer.style.opacity = String(i === 0 ? 1 : smoothstep(progress(t, frame.begin, FRAMES[i - 1].end)));
        layer.style.visibility = t < frame.begin || (i < 4 && t > frame.end) ? "hidden" : "visible";
      });
      // Foreground mist slips below the lens more quickly than the distant
      // architecture. Reverse playback retraces the same depth movement.
      const rush = smoothstep(progress(t, .48, .96));
      if (mistRef.current) {
        mistRef.current.style.transform = `translate3d(0, ${rush * 10}%, 0) scale(${1 + .32 * rush})`;
      }
      if (cameraRef.current) {
        const sway = Math.sin(t * Math.PI * 2) * Math.sin(t * Math.PI);
        cameraRef.current.style.transform = `translate3d(${1.8 * sway}px, ${-1.6 * rush}px, 0)`;
      }
      const opening = Math.sin(Math.PI * progress(t, .555, .73));
      if (lightRef.current) lightRef.current.style.opacity = String(opening * (.17 + .05 * Math.cos(t * 54)));
      if (flashRef.current) flashRef.current.style.opacity = String(opening * .035);
      if (blackRef.current) blackRef.current.style.opacity = String(forward ? smoothstep(progress(t, .9, 1)) : 0);
      if (!forward && elapsed >= .90) onNavigate();
      // A slow route holds the exterior until the homepage has committed.
      if (!forward && root && elapsed > .90 && homeReady.current) {
        root.style.opacity = String(1 - smoothstep(progress(elapsed, .90, 1)));
      }
    };

    const startedAt = performance.now();
    controlsRef.current = { renderAt, finish };

    const tick = (now: number) => {
      if (cancelled) return;
      const elapsedMs = now - startedAt;
      const t = Math.min(1, elapsedMs / duration);
      renderAt(t);
      if (t >= 1) {
        finish();
        return;
      }
      frameId = window.requestAnimationFrame(tick);
    };

    // Paint the exact opening frame before the first animation frame.
    renderAt(0);
    frameId = window.requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frameId);

    };
  }, [direction, reducedMotion, onNavigate, onComplete]);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      role="presentation"
      data-testid="cinematic-transition-overlay"
      data-direction={direction}
      className="fixed inset-0 z-[200] overflow-hidden bg-black touch-none select-none"
      style={
        {
          opacity: 0,
          contain: "layout paint",
          willChange: "opacity",
        } as CSSProperties
      }
    >
      {!reducedMotion && (
        <>
          <div ref={cameraRef} className="absolute inset-0 will-change-transform">
            {CINEMATIC_IMAGE_SOURCES.map((source, index) => (
              <div
                key={source}
                ref={(element) => {
                  layerRefs.current[index] = element;
                }}
                className="absolute will-change-[opacity,transform]"
                style={{
                  left: "50%",
                  top: "50%",
                  width: `max(100vw, calc(100dvh * ${index === 0 ? 1600 / 900 : 1672 / 941}))`,
                  aspectRatio: index === 0 ? "1600 / 900" : "1672 / 941",

                  opacity: index === 0 ? 1 : 0,
                  transformOrigin: "50% 50%",
                  backfaceVisibility: "hidden",
                }}
              >
                <img
                  src={source}
                  alt=""
                  draggable={false}
                  decoding="async"
                  className="h-full w-full object-cover object-center select-none"
                  style={{ pointerEvents: "none" }}
                />
              </div>
            ))}
          </div>

          {/* Low drifting ground fog */}
          <div ref={mistRef} className="pointer-events-none absolute inset-0 origin-bottom will-change-transform">
            <div className="cinematic-fog cinematic-fog-a absolute -bottom-[14%] -left-[15%] h-[62%] w-[130%]" />
            <div className="cinematic-fog cinematic-fog-b absolute -bottom-[8%] -left-[10%] h-[48%] w-[120%]" />
          </div>

          {/* Entrance lantern bloom */}
          <div
            ref={lightRef}
            className="pointer-events-none absolute left-1/2 top-[52%] h-[26vh] w-[24vw] rounded-full blur-3xl will-change-[opacity,transform]"
            style={{
              background:
                "radial-gradient(circle, rgba(255, 214, 140, 0.5) 0%, rgba(245, 158, 11, 0.22) 38%, rgba(168, 85, 247, 0.12) 62%, transparent 82%)",
            }}
          />

          {/* Door-opening light flicker */}
          <div
            ref={flashRef}
            className="pointer-events-none absolute inset-0 bg-[#f4e6c8] mix-blend-screen"
            style={{ opacity: 0 }}
          />

          {/* Cinematic vignette + depth shadows */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 88% 86% at 50% 52%, rgba(9, 8, 20, 0) 18%, rgba(9, 8, 20, 0.34) 58%, rgba(9, 8, 20, 0.82) 86%, rgba(4, 3, 10, 0.96) 100%)",
            }}
          />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[26%] bg-gradient-to-b from-[#04030a]/80 via-[#04030a]/20 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[30%] bg-gradient-to-t from-[#04030a]/85 via-[#090814]/35 to-transparent" />

          {/* Final darkness */}
          <div
            ref={blackRef}
            className="pointer-events-none absolute inset-0 bg-black"
            style={{ opacity: 0 }}
          />
        </>
      )}
    </div>
  );
});
