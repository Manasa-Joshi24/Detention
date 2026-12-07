"use client";

import type { ReactNode } from "react";
import { AtmosphereFog } from "@/components/animations/AtmosphereFog";

export type ScrimVariant = "hero" | "subtle" | "solid";

export interface StageContainerProps {
  children: ReactNode;
  header?: ReactNode;
  footer?: ReactNode;
  backgroundImage?: string;
  customBackdrop?: ReactNode;
  hideScrim?: boolean;
  scrimVariant?: ScrimVariant;
  showFog?: boolean;
  fogIntensity?: "subtle" | "medium";
  className?: string;
  mainClassName?: string;
}

const SCRIM_CLASSES: Record<ScrimVariant, string> = {
  hero: "bg-gradient-to-t from-surface via-surface/75 to-surface/40",
  subtle: "bg-gradient-to-t from-surface via-surface/65 to-surface/35",
  solid: "bg-surface/90",
};

export function StageContainer({
  children,
  header,
  footer,
  backgroundImage,
  customBackdrop,
  hideScrim = false,
  scrimVariant = "hero",
  showFog = true,
  fogIntensity = "medium",
  className = "",
  mainClassName = "",
}: StageContainerProps) {
  return (
    <div
      className={`relative min-h-dvh w-full max-w-full overflow-x-hidden flex flex-col justify-between bg-surface text-on-surface ${className}`.trim()}
    >
      {/* Atmospheric Moonlight & Midnight Sky Base */}
      {customBackdrop ? (
        customBackdrop
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at 50% 18%, rgba(168, 85, 247, 0.16) 0%, rgba(99, 102, 241, 0.12) 28%, rgba(23, 21, 46, 0.85) 62%, #090814 100%)",
            }}
          />
          <div
            className="absolute left-1/2 top-12 -translate-x-1/2 h-64 w-64 sm:h-96 sm:w-96 rounded-full opacity-25 blur-3xl"
            style={{
              background:
                "radial-gradient(circle, rgba(240, 219, 255, 0.45) 0%, rgba(168, 85, 247, 0.2) 50%, transparent 75%)",
            }}
          />
          {backgroundImage && (
            <div
              className="absolute inset-0 bg-cover bg-center bg-no-repeat"
              style={{ backgroundImage: `url("${backgroundImage}")` }}
            />
          )}
        </div>
      )}

      {/* Gradient Scrim */}
      {!hideScrim && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 ${SCRIM_CLASSES[scrimVariant]}`}
        />
      )}

      {/* Atmospheric Drifting Purple Fog */}
      {showFog && <AtmosphereFog intensity={fogIntensity} />}

      {/* Optional Top Header */}
      {header && <div className="relative z-20 w-full">{header}</div>}

      {/* Main Content Stage */}
      <main
        className={`relative z-20 flex-1 w-full flex flex-col ${mainClassName}`.trim()}
      >
        {children}
      </main>

      {/* Optional Footer */}
      {footer && <div className="relative z-20 w-full">{footer}</div>}
    </div>
  );
}
