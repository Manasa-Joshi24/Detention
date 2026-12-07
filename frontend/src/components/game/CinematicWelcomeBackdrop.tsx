"use client";

import { useEffect, type CSSProperties } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";

export const WELCOME_BACKDROP_IMAGE = "/images/intro-01.jpeg";

interface DustParticle {
  id: number;
  left: string;
  top: string;
  size: number;
  duration: string;
  delay: string;
}

interface LeafParticle {
  id: number;
  left: string;
  size: number;
  duration: string;
  delay: string;
}

interface WindowGlowSpot {
  id: string;
  left: string;
  top: string;
  width: string;
  height: string;
  duration: string;
  delay: string;
}

// Deterministic particle coordinates (SSR-hydration safe)
const DUST_PARTICLES: readonly DustParticle[] = [
  { id: 1, left: "12%", top: "78%", size: 3, duration: "8.5s", delay: "0s" },
  { id: 2, left: "24%", top: "64%", size: 2, duration: "10.2s", delay: "1.4s" },
  { id: 3, left: "35%", top: "82%", size: 4, duration: "9.4s", delay: "0.7s" },
  { id: 4, left: "46%", top: "72%", size: 2.5, duration: "11.0s", delay: "2.1s" },
  { id: 5, left: "58%", top: "66%", size: 3, duration: "8.8s", delay: "1.1s" },
  { id: 6, left: "67%", top: "79%", size: 2, duration: "10.6s", delay: "2.8s" },
  { id: 7, left: "76%", top: "58%", size: 3.5, duration: "9.1s", delay: "0.4s" },
  { id: 8, left: "86%", top: "74%", size: 2.5, duration: "11.5s", delay: "1.9s" },
  { id: 9, left: "19%", top: "52%", size: 2, duration: "12.0s", delay: "3.2s" },
  { id: 10, left: "53%", top: "56%", size: 3, duration: "9.8s", delay: "2.4s" },
  { id: 11, left: "82%", top: "48%", size: 2, duration: "10.4s", delay: "0.9s" },
  { id: 12, left: "41%", top: "45%", size: 2.5, duration: "11.8s", delay: "3.6s" },
];

const FALLING_LEAVES: readonly LeafParticle[] = [
  { id: 1, left: "14%", size: 10, duration: "13s", delay: "0s" },
  { id: 2, left: "32%", size: 8, duration: "16s", delay: "3.5s" },
  { id: 3, left: "56%", size: 9, duration: "14.5s", delay: "1.8s" },
  { id: 4, left: "74%", size: 11, duration: "15.5s", delay: "5.2s" },
  { id: 5, left: "88%", size: 8, duration: "12.5s", delay: "2.6s" },
];

const WINDOW_FLICKERS: readonly WindowGlowSpot[] = [
  { id: "w-left-top", left: "29.5%", top: "36%", width: "3.6%", height: "6.5%", duration: "5.4s", delay: "0.2s" },
  { id: "w-left-low", left: "34.5%", top: "47.5%", width: "3.6%", height: "7%", duration: "6.8s", delay: "1.7s" },
  { id: "w-center-left", left: "45.5%", top: "34%", width: "3.6%", height: "7%", duration: "4.9s", delay: "0.9s" },
  { id: "w-right-top", left: "73.2%", top: "36.5%", width: "3.6%", height: "6.5%", duration: "7.2s", delay: "2.3s" },
  { id: "gate-lantern", left: "89.2%", top: "35%", width: "4.2%", height: "8%", duration: "4.2s", delay: "0.5s" },
];

export interface CinematicWelcomeBackdropProps {
  isTransitioning: boolean;
  reducedMotion?: boolean;
}

export function CinematicWelcomeBackdrop({
  isTransitioning,
  reducedMotion = false,
}: CinematicWelcomeBackdropProps) {
  const osReduced = useReducedMotion();
  const disableMotion = Boolean(reducedMotion || osReduced);

  const rawParallaxX = useMotionValue(0);
  const rawParallaxY = useMotionValue(0);
  const parallaxX = useSpring(rawParallaxX, { stiffness: 45, damping: 18 });
  const parallaxY = useSpring(rawParallaxY, { stiffness: 45, damping: 18 });

  useEffect(() => {
    if (disableMotion || isTransitioning) {
      rawParallaxX.set(0);
      rawParallaxY.set(0);
      return;
    }

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const nx = event.clientX / window.innerWidth - 0.5;
      const ny = event.clientY / window.innerHeight - 0.5;
      rawParallaxX.set(-nx * 18);
      rawParallaxY.set(-ny * 12);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", handlePointerMove);
  }, [disableMotion, isTransitioning, rawParallaxX, rawParallaxY]);

  return (
    <div
      aria-hidden="true"
      data-testid="cinematic-welcome-backdrop"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-surface"
    >
      {/* Mouse-parallax wrapper (settles smoothly to 0 during entrance) */}
      <motion.div
        className="absolute inset-0 will-change-transform"
        style={
          disableMotion || isTransitioning
            ? undefined
            : { x: parallaxX, y: parallaxY }
        }
      >
        {/* Layer 1: Continuous, silky-smooth GPU zoom toward entrance door (54%, 60%) */}
        <motion.div
          className="relative h-full w-full will-change-transform"
          style={{ transformOrigin: "54% 60%" }}
          initial={{ scale: 1.03 }}
          animate={{
            scale: isTransitioning
              ? disableMotion
                ? 1.06
                : 3.55
              : 1.03,
          }}
          transition={
            isTransitioning
              ? disableMotion
                ? { duration: 0.45, ease: "easeOut" }
                : { duration: 3.45, ease: [0.32, 0.04, 0.22, 1] }
              : { duration: 0.4, ease: "easeOut" }
          }
        >
          {/* Layer 2: Subtle walking camera bob & sway (separate from zoom so zoom never stutters) */}
          <motion.div
            className="relative h-full w-full will-change-transform"
            initial={{ x: 0, y: 0, rotate: 0, scale: 1 }}
            animate={
              isTransitioning
                ? disableMotion
                  ? { x: 0, y: 0, rotate: 0, scale: 1 }
                  : {
                      y: [0, -5, 1, -6, 1, -5, 0],
                      rotate: [0, -0.35, 0.25, -0.3, 0.2, -0.2, 0],
                      scale: 1,
                    }
                : disableMotion
                  ? { x: 0, y: 0, rotate: 0, scale: 1 }
                  : {
                      scale: [1, 1.035, 1],
                      x: [0, -8, 6, 0],
                      y: [0, -5, 4, 0],
                    }
            }
            transition={
              isTransitioning
                ? disableMotion
                  ? { duration: 0 }
                  : { duration: 3.4, ease: "easeInOut" }
                : disableMotion
                  ? { duration: 0 }
                  : { duration: 24, repeat: Infinity, ease: "easeInOut" }
            }
          >
            {/* Haunted School Cinematic Image */}
            <img
              src={WELCOME_BACKDROP_IMAGE}
              alt=""
              className="h-full w-full object-cover object-center select-none"
            />

            {/* Subtle Moonlight Halo (upper-right ~73%, 14%) */}
            {!disableMotion && (
              <motion.div
                className="absolute rounded-full blur-2xl"
                style={{
                  left: "63%",
                  top: "3%",
                  width: "22%",
                  height: "28%",
                  background:
                    "radial-gradient(circle, rgba(224, 212, 255, 0.32) 0%, rgba(129, 140, 248, 0.14) 50%, transparent 78%)",
                }}
                animate={{
                  opacity: [0.45, 0.85, 0.45],
                  scale: [0.98, 1.05, 0.98],
                }}
                transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
              />
            )}

            {/* Entrance Door Haunted Lantern Bloom (intensifies as camera approaches) */}
            {!disableMotion && (
              <motion.div
                className="absolute rounded-full blur-2xl"
                style={{
                  left: "47%",
                  top: "52%",
                  width: "14%",
                  height: "18%",
                  background:
                    "radial-gradient(circle, rgba(251, 191, 36, 0.42) 0%, rgba(168, 85, 247, 0.18) 52%, transparent 80%)",
                }}
                animate={{
                  opacity: isTransitioning ? [0.3, 0.9, 0.4] : [0.25, 0.48, 0.25],
                  scale: isTransitioning ? [1, 1.35, 1.1] : [0.95, 1.05, 0.95],
                }}
                transition={
                  isTransitioning
                    ? { duration: 3.0, ease: "easeInOut" }
                    : { duration: 5.5, repeat: Infinity, ease: "easeInOut" }
                }
              />
            )}

            {/* Occasional Window & Gate Lantern Flickers */}
            {!disableMotion &&
              WINDOW_FLICKERS.map((spot) => (
                <div
                  key={spot.id}
                  className="welcome-window-flicker absolute rounded-sm blur-md"
                  style={
                    {
                      left: spot.left,
                      top: spot.top,
                      width: spot.width,
                      height: spot.height,
                      background:
                        "radial-gradient(circle, rgba(251, 191, 36, 0.52) 0%, rgba(245, 158, 11, 0.18) 55%, transparent 80%)",
                      "--flicker-duration": spot.duration,
                      "--flicker-delay": spot.delay,
                    } as CSSProperties
                  }
                />
              ))}
          </motion.div>
        </motion.div>
      </motion.div>

      {/* Layered Volumetric Fog */}
      {!disableMotion && (
        <>
          <div
            className="welcome-fog-slow absolute -inset-x-[10%] bottom-0 h-[48%]"
            style={{
              background:
                "radial-gradient(ellipse 75% 60% at 30% 85%, rgba(99, 102, 241, 0.24) 0%, rgba(73, 0, 128, 0.12) 45%, transparent 75%)",
            }}
          />
          <div
            className="welcome-fog-fast absolute -inset-x-[12%] bottom-0 h-[40%]"
            style={{
              background:
                "radial-gradient(ellipse 70% 55% at 72% 90%, rgba(168, 85, 247, 0.2) 0%, rgba(23, 21, 46, 0.25) 55%, transparent 80%)",
            }}
          />

          {/* Foreground Mist Surge during Haunted Entry */}
          <motion.div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at 54% 60%, transparent 18%, rgba(49, 27, 94, 0.35) 55%, rgba(9, 8, 20, 0.72) 100%)",
            }}
            initial={{ opacity: 0, scale: 1 }}
            animate={
              isTransitioning
                ? { opacity: [0, 0.85, 0.45], scale: [1, 1.35, 1.75] }
                : { opacity: 0, scale: 1 }
            }
            transition={{ duration: 3.1, ease: "easeOut" }}
          />
        </>
      )}

      {/* Floating Dust Particles & Falling Leaves */}
      {!disableMotion && (
        <div className="absolute inset-0 overflow-hidden">
          {DUST_PARTICLES.map((p) => (
            <span
              key={p.id}
              className="welcome-dust absolute rounded-full bg-on-primary-container/60 shadow-[0_0_6px_rgba(240,219,255,0.6)]"
              style={
                {
                  left: p.left,
                  top: p.top,
                  width: `${p.size}px`,
                  height: `${p.size}px`,
                  "--dust-duration": p.duration,
                  "--dust-delay": p.delay,
                } as CSSProperties
              }
            />
          ))}

          {FALLING_LEAVES.map((leaf) => (
            <span
              key={leaf.id}
              className="welcome-leaf absolute -top-6 rounded-tl-full rounded-br-full bg-danger/55 blur-[0.3px]"
              style={
                {
                  left: leaf.left,
                  width: `${leaf.size}px`,
                  height: `${Math.round(leaf.size * 0.65)}px`,
                  "--leaf-duration": leaf.duration,
                  "--leaf-delay": leaf.delay,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* Balanced Edge Vignette + Readability Gradient */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 48%, rgba(9, 8, 20, 0.14) 0%, rgba(9, 8, 20, 0.48) 65%, rgba(9, 8, 20, 0.86) 100%)",
        }}
      />
      <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-surface/85 via-surface/35 to-transparent" />

      {/* Smooth Fade to Black at Entrance Threshold */}
      <motion.div
        className="absolute inset-0 bg-black"
        initial={{ opacity: 0 }}
        animate={{ opacity: isTransitioning ? 1 : 0 }}
        transition={
          isTransitioning
            ? disableMotion
              ? { duration: 0.42, ease: "easeInOut" }
              : { duration: 0.95, delay: 2.5, ease: "easeIn" }
            : { duration: 0.25 }
        }
      />
    </div>
  );
}
