"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { DoorTransition, type DoorTransitionConfig } from "./DoorTransition";
import { getDoorTransitionConfig } from "@/data";

export interface DoorTransitionContextValue {
  isTransitioning: boolean;
  playDoorTransition: (fromLevel: number, toLevel: number, onComplete: () => void) => boolean;
}

const DoorTransitionContext = createContext<DoorTransitionContextValue | null>(null);

export function useDoorTransition() {
  const context = useContext(DoorTransitionContext);
  if (!context) {
    throw new Error("useDoorTransition must be used within DoorTransitionProvider");
  }
  return context;
}

export interface DoorTransitionProviderProps {
  children: ReactNode;
}

export function DoorTransitionProvider({ children }: DoorTransitionProviderProps) {
  const [activeConfig, setActiveConfig] = useState<DoorTransitionConfig | null>(null);
  const [onComplete, setOnComplete] = useState<(() => void) | null>(null);

  const playDoorTransition = useCallback(
    (fromLevel: number, toLevel: number, completionCallback: () => void) => {
      if (activeConfig) return false; // Already transitioning

      const config = getDoorTransitionConfig(fromLevel, toLevel);
      if (!config) {
        console.warn(`No door transition config for ${fromLevel} → ${toLevel}`);
        completionCallback();
        return false;
      }

      setActiveConfig(config);
      setOnComplete(() => completionCallback);
      return true;
    },
    [activeConfig],
  );

  const handleTransitionComplete = useCallback(() => {
    if (onComplete) {
      onComplete();
    }
    setActiveConfig(null);
    setOnComplete(null);
  }, [onComplete]);

  return (
    <DoorTransitionContext.Provider
      value={{
        isTransitioning: Boolean(activeConfig),
        playDoorTransition,
      }}
    >
      {children}
      {activeConfig && (
        <DoorTransition config={activeConfig} onComplete={handleTransitionComplete} />
      )}
    </DoorTransitionContext.Provider>
  );
}
