"use client";

import {
  useCallback,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { useReducedMotion } from "motion/react";
import { audioService } from "@/services";
import styles from "./HauntedButton.module.css";

export type HauntedButtonVariant =
  | "start"
  | "continue"
  | "leaderboard"
  | "howto";

export interface HauntedButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  variant: HauntedButtonVariant;
  icon: ReactNode;
  children: ReactNode;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<HauntedButtonVariant, string> = {
  start: styles.variantStart,
  continue: styles.variantContinue,
  leaderboard: styles.variantLeaderboard,
  howto: styles.variantHowto,
};

const SPARKLES_BY_VARIANT: Partial<
  Record<
    HauntedButtonVariant,
    readonly { left: string; top: string; delay: string }[]
  >
> = {
  start: [
    { left: "16%", top: "24%", delay: "0s" },
    { left: "84%", top: "28%", delay: "1.1s" },
    { left: "78%", top: "74%", delay: "2.0s" },
  ],
  leaderboard: [
    { left: "18%", top: "26%", delay: "0.2s" },
    { left: "80%", top: "22%", delay: "1.4s" },
    { left: "86%", top: "70%", delay: "0.8s" },
  ],
};

export function HauntedButton({
  variant,
  icon,
  children,
  fullWidth = false,
  disabled = false,
  className = "",
  onClick,
  onPointerEnter,
  onPointerMove,
  onPointerLeave,
  ...rest
}: HauntedButtonProps) {
  const osReducedMotion = useReducedMotion();
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const lastHoverSfxAtRef = useRef<number>(0);

  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({
    rx: 0,
    ry: 0,
  });
  const [rippleKey, setRippleKey] = useState<number>(0);

  const handlePointerEnter = useCallback(
    (e: PointerEvent<HTMLButtonElement>) => {
      if (!disabled && e.pointerType === "mouse") {
        const now = Date.now();
        if (now - lastHoverSfxAtRef.current > 240) {
          lastHoverSfxAtRef.current = now;
          audioService.playSfx("hover");
        }
      }
      onPointerEnter?.(e);
    },
    [disabled, onPointerEnter],
  );

  const handlePointerMove = useCallback(
    (e: PointerEvent<HTMLButtonElement>) => {
      if (
        !disabled &&
        !osReducedMotion &&
        e.pointerType === "mouse" &&
        buttonRef.current
      ) {
        const rect = buttonRef.current.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        setTilt({
          rx: Number((-ny * 6).toFixed(2)),
          ry: Number((nx * 6).toFixed(2)),
        });
      }
      onPointerMove?.(e);
    },
    [disabled, osReducedMotion, onPointerMove],
  );

  const handlePointerLeave = useCallback(
    (e: PointerEvent<HTMLButtonElement>) => {
      setTilt({ rx: 0, ry: 0 });
      onPointerLeave?.(e);
    },
    [onPointerLeave],
  );

  const handleClick = useCallback(
    (e: MouseEvent<HTMLButtonElement>) => {
      if (disabled) return;
      if (!osReducedMotion) {
        setRippleKey((prev) => prev + 1);
      }
      onClick?.(e);
    },
    [disabled, osReducedMotion, onClick],
  );

  const sparkles = SPARKLES_BY_VARIANT[variant];

  return (
    <button
      ref={buttonRef}
      type="button"
      disabled={disabled}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={handleClick}
      style={
        !disabled && !osReducedMotion && (tilt.rx !== 0 || tilt.ry !== 0)
          ? {
              transform: `perspective(700px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-2px) scale(1.04)`,
            }
          : undefined
      }
      className={`${styles.hauntedBtn} ${VARIANT_CLASSES[variant]} ${
        fullWidth ? "w-full" : ""
      } ${className}`.trim()}
      {...rest}
    >
      {/* Top Glass Specular Highlight */}
      <span aria-hidden="true" className={styles.glassSheen} />

      {/* Internal Drifting Smoke / Mist */}
      {!disabled && <span aria-hidden="true" className={styles.smokeLayer} />}

      {/* Travelling Border Light Streak */}
      {!disabled && <span aria-hidden="true" className={styles.borderStreak} />}

      {/* Hover Diagonal Light Sweep */}
      {!disabled && <span aria-hidden="true" className={styles.sweepLayer} />}

      {/* Creeping Ivy Corner Silhouettes */}
      <svg
        aria-hidden="true"
        viewBox="0 0 64 28"
        className="pointer-events-none absolute left-2 top-0 h-6 w-14 text-[#070511]/80 z-[2]"
        fill="currentColor"
      >
        <path d="M2 2 C14 4, 22 10, 32 14 M10 4 L7 11 L14 9 Z M20 8 L18 16 L25 12 Z M28 12 L27 18 L33 15 Z" />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 64 28"
        className="pointer-events-none absolute right-2 top-0 h-6 w-14 text-[#070511]/80 z-[2] -scale-x-100"
        fill="currentColor"
      >
        <path d="M2 2 C14 4, 22 10, 32 14 M10 4 L7 11 L14 9 Z M20 8 L18 16 L25 12 Z M28 12 L27 18 L33 15 Z" />
      </svg>

      {/* Subtle Mysterious Window / Glow Accent on How to Play */}
      {variant === "howto" && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-6 top-1/2 -translate-y-1/2 h-6 w-4 rounded-t-full border border-gold/25 bg-gold/10 blur-[0.5px] z-[1]"
        />
      )}

      {/* Animated Golden Sparkles */}
      {!disabled &&
        sparkles?.map((sp, idx) => (
          <span
            key={idx}
            aria-hidden="true"
            className={styles.sparkle}
            style={{
              left: sp.left,
              top: sp.top,
              animationDelay: sp.delay,
            }}
          />
        ))}

      {/* Click Energy Ripple */}
      {rippleKey > 0 && (
        <span
          key={rippleKey}
          aria-hidden="true"
          className={styles.clickRipple}
        />
      )}

      {/* Glowing Icon */}
      <span
        aria-hidden="true"
        className={`${styles.iconGlow} relative z-[6] inline-flex items-center justify-center shrink-0`}
      >
        {icon}
      </span>

      {/* High-Contrast Cinematic Typography */}
      <span className="relative z-[6] font-display text-base sm:text-lg font-bold tracking-wide text-on-surface drop-shadow-[0_2px_8px_rgba(9,8,20,0.95)] whitespace-nowrap">
        {children}
      </span>
    </button>
  );
}
