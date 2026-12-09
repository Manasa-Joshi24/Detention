import type { AudioCue } from "@/services/audio";

const layers = "/images/transitions/layers";
const school = "/images/intro-01.jpeg";
const classroom = "/images/classroom-bg-v2.png";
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
  lock: Point; // All close-up coordinates use the same 1600 x 900 master shot.
  leaves: readonly Leaf[];
  key?: { width: number; shaftY: number; angle: number };
  light: string;
  release: AudioCue;
  movement: AudioCue;
}
export const DOOR_TRANSITIONS: Record<string, DoorTransitionConfig> = {
  "1-2": { name: "classroom", room: classroom, focus: [92, 50], destination: library, route: "/game/library",
    lock: [677,518], leaves: [[652,133,304,722,"right"]], key: { width: 102, shaftY: 50, angle: 13 },
    light: "#f8ca79", release: "unlock", movement: "drawer" },
  "2-3": { name: "library", room: library, focus: [69,41], destination: corridor, route: "/game/corridor",
    lock: [807,498], leaves: [[545,91,265,692,"left"],[810,90,265,693,"right"]], key: { width: 112, shaftY: 54, angle: 9 },
    light: "#c591ff", release: "libraryChains", movement: "libraryDoor" },
  "3-4": { name: "corridor", room: corridor, focus: [48,48], destination: "laboratory", route: "/game/laboratory",
    lock: [805,468], leaves: [[535,64,550,710,"slide"]], key: { width: 108, shaftY: 44, angle: 6 },
    light: "#d4b5ff", release: "unlock", movement: "libraryPlacement" },
  "4-5": { name: "lab", room: "laboratory", focus: [50,40], destination: gateCourt, route: "/escape",
    lock: [794,468], leaves: [[515,64,550,710,"slide"]], light: "#93f4d0", release: "illuminate", movement: "libraryPlacement" },
  "5-6": { name: "gate", room: gateCourt, focus: [50,50], destination: school, route: "/results",
    lock: [800,587], leaves: [[553,209,247,605,"left"],[800,207,250,607,"right"]],
    light: "#ffdc94", release: "unlock", movement: "libraryDoor" },
};
export function getDoorTransitionConfig(from: number, to: number) {
  return DOOR_TRANSITIONS[`${from}-${to}`] ?? null;
}
export function layer(config: DoorTransitionConfig, part: string | number) {
  return `${layers}/${config.name}-${part}.webp`;
}
