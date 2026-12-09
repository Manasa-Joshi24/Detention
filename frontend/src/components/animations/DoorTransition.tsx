"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { audioService } from "@/services";

export interface DoorTransitionConfig {
  levelFrom: number;
  levelTo: number;
  roomViewSrc: string;
  doorSrc: string;
  doorFrameSrc?: string;
  keySrc?: string;
  keyRequired: boolean;
  doorType: "hinged-left" | "hinged-right" | "double" | "sliding";
  keyholePosition: { x: number; y: number }; // Percentage coordinates
  hingePosition?: "left" | "right";
  destinationSrc: string;
  ambience: string;
}

export interface DoorTransitionProps {
  config: DoorTransitionConfig;
  onComplete: () => void;
}

type TransitionPhase =
  | "room-out" // Fade HUD, zoom to door
  | "door-closeup" // Full-screen door view
  | "key-insertion" // Animate key (if required)
  | "key-turn" // Rotate key in lock
  | "door-opening" // Door opens revealing destination
  | "room-in" // Camera moves through doorway
  | "complete";

export function DoorTransition({ config, onComplete }: DoorTransitionProps) {
  const osReducedMotion = useReducedMotion();
  const [phase, setPhase] = useState<TransitionPhase>("room-out");
  const [keyPosition, setKeyPosition] = useState({ x: 50, y: 120 });
  const [keyRotation, setKeyRotation] = useState(0);
  const [keyOpacity, setKeyOpacity] = useState(0);
  const [doorAngle, setDoorAngle] = useState(0);
  const [cameraZ, setCameraZ] = useState(0);
  const timeoutRef = useRef<number | null>(null);

  const disableMotion = Boolean(osReducedMotion);

  useEffect(() => {
    const delay = (ms: number) =>
      new Promise<void>((resolve) => {
        timeoutRef.current = window.setTimeout(resolve, ms);
      });

    // Start transition sequence
    const sequence = async () => {
      // Phase 1: Room-out (1.2s)
      audioService.playSfx("step");
      await delay(disableMotion ? 100 : 1200);
      
      setPhase("door-closeup");
      await delay(disableMotion ? 100 : 400);

      if (config.keyRequired) {
        // Phase 2: Key insertion (1.5s)
        setPhase("key-insertion");
        setKeyOpacity(1);
        audioService.playSfx("key");
        await delay(disableMotion ? 100 : 600);

        // Animate key moving to keyhole
        setKeyPosition({
          x: config.keyholePosition.x,
          y: config.keyholePosition.y,
        });
        await delay(disableMotion ? 100 : 800);

        audioService.playSfx("key");
        await delay(disableMotion ? 50 : 100);

        // Phase 3: Key turn (0.8s)
        setPhase("key-turn");
        setKeyRotation(90);
        audioService.playSfx("unlock");
        await delay(disableMotion ? 100 : 800);
      }

      // Phase 4: Door opening (2s)
      setPhase("door-opening");
      audioService.playSfx("drawer"); // Creaking sound
      
      if (config.doorType === "hinged-left" || config.doorType === "hinged-right") {
        const maxAngle = config.doorType === "hinged-left" ? -95 : 95;
        setDoorAngle(maxAngle);
      }
      
      await delay(disableMotion ? 100 : 2000);

      // Phase 5: Room-in (1.5s)
      setPhase("room-in");
      audioService.playSfx("step");
      setCameraZ(100);
      await delay(disableMotion ? 100 : 1500);

      setPhase("complete");
      audioService.playSfx("victory");
      onComplete();
    };

    sequence();

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [config, disableMotion, onComplete]);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-surface">
      {/* Room-out phase */}
      {phase === "room-out" && (
        <motion.div
          className="absolute inset-0"
          initial={{ scale: 1 }}
          animate={{ scale: 1.2 }}
          transition={{ duration: disableMotion ? 0.1 : 1.2, ease: "easeInOut" }}
        >
          <img
            src={config.roomViewSrc}
            alt="Current room"
            className="w-full h-full object-cover"
          />
        </motion.div>
      )}

      {/* Door closeup and key phases */}
      {(phase === "door-closeup" ||
        phase === "key-insertion" ||
        phase === "key-turn" ||
        phase === "door-opening") && (
        <div className="absolute inset-0 flex items-center justify-center bg-surface">
          {/* Destination environment behind door */}
          {phase === "door-opening" && (
            <motion.div
              className="absolute inset-0"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: disableMotion ? 0.1 : 2, ease: "easeOut" }}
            >
              <img
                src={config.destinationSrc}
                alt="Destination room"
                className="w-full h-full object-cover"
              />
            </motion.div>
          )}

          {/* Door frame (static) */}
          {config.doorFrameSrc && (
            <div className="absolute inset-0 pointer-events-none">
              <img
                src={config.doorFrameSrc}
                alt=""
                className="w-full h-full object-contain"
              />
            </div>
          )}

          {/* Door panel (animated) */}
          <motion.div
            className="absolute inset-0 flex items-center justify-center"
            style={{
              transformStyle: "preserve-3d",
              perspective: "1200px",
            }}
          >
            <motion.img
              src={config.doorSrc}
              alt="Door"
              className="max-w-full max-h-full object-contain"
              style={{
                transformOrigin:
                  config.doorType === "hinged-left"
                    ? "left center"
                    : config.doorType === "hinged-right"
                      ? "right center"
                      : "center center",
              }}
              animate={{
                rotateY: doorAngle,
              }}
              transition={{
                duration: disableMotion ? 0.1 : 2,
                ease: [0.42, 0, 0.58, 1],
              }}
            />
          </motion.div>

          {/* Key (if required) */}
          {config.keyRequired && config.keySrc && (
            <motion.img
              src={config.keySrc}
              alt="Key"
              className="absolute w-16 h-16 object-contain pointer-events-none"
              style={{
                left: `${keyPosition.x}%`,
                top: `${keyPosition.y}%`,
                transform: `translate(-50%, -50%) rotate(${keyRotation}deg)`,
                opacity: keyOpacity,
                filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.5))",
              }}
              transition={{
                duration: disableMotion ? 0.1 : 0.8,
                ease: "easeInOut",
              }}
            />
          )}
        </div>
      )}

      {/* Room-in phase */}
      {phase === "room-in" && (
        <motion.div
          className="absolute inset-0"
          initial={{ scale: 1.2, z: 0 }}
          animate={{ scale: 1, z: cameraZ }}
          transition={{ duration: disableMotion ? 0.1 : 1.5, ease: "easeOut" }}
        >
          <img
            src={config.destinationSrc}
            alt="Destination room"
            className="w-full h-full object-cover"
          />
        </motion.div>
      )}
    </div>
  );
}
