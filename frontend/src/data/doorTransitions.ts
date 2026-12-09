import type { DoorTransitionConfig } from "@/components/animations/DoorTransition";

/**
 * Level-specific door transition configurations.
 * Each defines artwork, positions, mechanics, and audio for one room-to-room transition.
 */

export const DOOR_TRANSITION_CLASSROOM_TO_LIBRARY: DoorTransitionConfig = {
  levelFrom: 1,
  levelTo: 2,
  roomViewSrc: "/images/transitions/assets/classroom/room-view.png",
  doorSrc: "/images/transitions/assets/classroom/door.png",
  keySrc: "/images/transitions/assets/classroom/key.png",
  keyRequired: true,
  doorType: "hinged-right",
  keyholePosition: { x: 85, y: 52 }, // Measured on classroom door artwork
  hingePosition: "left",
  destinationSrc: "/images/transitions/assets/library/room-view.png",
  ambience: "library",
};

export const DOOR_TRANSITION_LIBRARY_TO_CORRIDOR: DoorTransitionConfig = {
  levelFrom: 2,
  levelTo: 3,
  roomViewSrc: "/images/transitions/assets/library/room-view.png",
  doorSrc: "/images/transitions/assets/library/door-closed.png",
  doorFrameSrc: "/images/transitions/assets/library/door-frames/frame-01.png",
  keySrc: "/images/classroom/assets/classroom-key.png", // Reuse existing
  keyRequired: true,
  doorType: "double",
  keyholePosition: { x: 50, y: 55 },
  destinationSrc: "/images/transitions/assets/corridor/room-view.png",
  ambience: "corridor",
};

export const DOOR_TRANSITION_CORRIDOR_TO_LABORATORY: DoorTransitionConfig = {
  levelFrom: 3,
  levelTo: 4,
  roomViewSrc: "/images/transitions/assets/corridor/room-view.png",
  doorSrc: "/images/transitions/assets/corridor/laboratory-door-closed.png",
  keySrc: "/images/transitions/assets/corridor/security-key.png",
  keyRequired: true,
  doorType: "sliding",
  keyholePosition: { x: 90, y: 50 },
  destinationSrc: "/images/laboratory-bg.png", // Reuse existing
  ambience: "laboratory",
};

export const DOOR_TRANSITION_LABORATORY_TO_GATE: DoorTransitionConfig = {
  levelFrom: 4,
  levelTo: 5,
  roomViewSrc: "/images/laboratory-bg.png",
  doorSrc: "/images/lab-exit-door.png", // Placeholder - use actual asset
  keySrc: "", // No physical key - puzzle-based
  keyRequired: false,
  doorType: "sliding",
  keyholePosition: { x: 50, y: 50 },
  destinationSrc: "/images/school-exterior.png", // Reuse existing
  ambience: "exterior",
};

export const DOOR_TRANSITION_GATE_TO_ESCAPE: DoorTransitionConfig = {
  levelFrom: 5,
  levelTo: 6,
  roomViewSrc: "/images/school-exterior.png",
  doorSrc: "/images/main-gate-closed.png", // Placeholder
  doorFrameSrc: "/images/gate-frame.png", // Placeholder
  keySrc: "",
  keyRequired: false,
  doorType: "double",
  keyholePosition: { x: 50, y: 50 },
  destinationSrc: "/images/transitions/assets/final-gate/exterior-reveal-reference.png",
  ambience: "peaceful-exterior",
};

export const DOOR_TRANSITIONS: Record<string, DoorTransitionConfig> = {
  "1-2": DOOR_TRANSITION_CLASSROOM_TO_LIBRARY,
  "2-3": DOOR_TRANSITION_LIBRARY_TO_CORRIDOR,
  "3-4": DOOR_TRANSITION_CORRIDOR_TO_LABORATORY,
  "4-5": DOOR_TRANSITION_LABORATORY_TO_GATE,
  "5-6": DOOR_TRANSITION_GATE_TO_ESCAPE,
};

/**
 * Get door transition config for a level transition.
 */
export function getDoorTransitionConfig(
  fromLevel: number,
  toLevel: number,
): DoorTransitionConfig | null {
  const key = `${fromLevel}-${toLevel}`;
  return DOOR_TRANSITIONS[key] ?? null;
}
