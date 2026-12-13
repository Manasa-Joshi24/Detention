import type { AudioCue } from "@/services/audio";

const layers = "/images/transitions/layers";
const school = "/images/intro-01.jpeg";
const classroomToLibrary = "/images/victory/victory-classroom-to-library.png";
const library = "/images/library/assets/library-background.png";
const corridor = "/images/corridor/assets/corridor-background.png";
export const gateCourt = `${layers}/gate-court.webp`;

type Point = readonly [number, number];
type Leaf = readonly [x: number, y: number, width: number, height: number, movement: "left" | "right" | "slide"];
export interface DoorTransitionConfig {
  name: string;
  room: string;
  focus: Point; // Source artwork percentages.
  destination: string;
  route: string;
  zoomOnly?: boolean;
  destinationLabel?: string;
  lock: Point; // All close-up coordinates use the same 1600 x 900 master shot.
  leaves: readonly Leaf[];
  key?: { width: number; shaftY: number; angle: number };
  light: string;
  release: AudioCue;
  movement: AudioCue;
}
export const DOOR_TRANSITIONS: Record<string, DoorTransitionConfig> = {
  "1-2": { name: "classroom", room: classroomToLibrary, focus: [82, 48], destination: library, route: "/game/library", zoomOnly: true, destinationLabel: "the Library",
    lock: [677,518], leaves: [],
    light: "#f8ca79", release: "unlock", movement: "drawer" },
  "2-3": { name: "library", room: "/images/victory/victory-library-to-corridor.png", focus: [82,48], destination: corridor, route: "/game/corridor", zoomOnly: true, destinationLabel: "the Forbidden Corridor",
    lock: [807,498], leaves: [], light: "#c591ff", release: "libraryChains", movement: "libraryDoor" },
  "3-4": { name: "corridor", room: "/images/victory/victory-corridor-to-sciencelab.png", focus: [82,48], destination: "laboratory", route: "/game/laboratory", zoomOnly: true, destinationLabel: "the Science Laboratory",
    lock: [805,468], leaves: [], light: "#d4b5ff", release: "unlock", movement: "libraryPlacement" },
  "4-5": { name: "lab", room: "/images/victory/victory-sciencelab-to-maingate.png", focus: [82,48], destination: gateCourt, route: "/escape", zoomOnly: true, destinationLabel: "the Main Gate",
    lock: [794,468], leaves: [], light: "#93f4d0", release: "illuminate", movement: "libraryPlacement" },
  /* Keep the dedicated gate key-turn and door-opening cinematic for the final escape. */
  "5-6": { name: "gate", room: gateCourt, focus: [50,50], destination: school, route: "/results",
    lock: [800,587], leaves: [[553,209,247,605,"left"],[800,207,250,607,"right"]],
    light: "#ffdc94", release: "unlock", movement: "libraryDoor" },
};
export function getDoorTransitionConfig(from: number, to: number) {
  return DOOR_TRANSITIONS[`${from}-${to}`] ?? null;
}

export const libraryExitPassage: DoorTransitionConfig = {
  ...DOOR_TRANSITIONS["2-3"],
  room: library,
  focus: [83, 48],
  zoomOnly: false,
  lock: [807, 478],
  leaves: [[542, 87, 265, 693, "left"], [807, 87, 265, 693, "right"]],
  key: { width: 260, shaftY: 50, angle: 0 },
};
export function layer(config: DoorTransitionConfig, part: string | number) {
  return `${layers}/${config.name}-${part}.webp`;
}
