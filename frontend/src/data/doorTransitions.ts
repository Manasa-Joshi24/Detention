import type { AudioCue } from "@/services/audio";

const layers = "/images/transitions/layers";
const school = "/images/intro-01.jpeg";
const classroomToLibrary = "/images/victory/victory-classroom-to-library.png";
const library = "/images/library/assets/library-background.png";
const corridor = "/images/corridor/assets/corridor-background.png";
export const gateCourt = `${layers}/gate-court.webp`;

type Point = readonly [number, number];
/** One shared canvas for every layer: frame (transparent opening), hinged leaf, room behind. */
export interface DoorLayers {
  canvas: Point;
  under: string;
  frame: string;
  leaf: string;
  hinge: Point; // canvas px
  center: Point; // canvas px, opening centre
  openDeg: number; // how far the leaf stands open once unlocked
}
const labDoorDir = "/images/transitions/corridor-to-lab/assets";
/** Corridor -> Laboratory door kit (anchors from assets/anchors.json, 1672 x 941 canvas). */
export const LAB_DOOR = {
  approach: `${labDoorDir}/corridor-approach.png`,
  closed: `${labDoorDir}/door-closed.png`,
  lock: `${labDoorDir}/lock-closeup.png`,
  key: `${labDoorDir}/security-key.png`,
  lockCrop: [568, 314, 609, 343] as const, // x, y, w, h on the canvas
  keyhole: [875, 493] as const,
  farDoor: [1180, 430] as const, // vanishing door in the approach shot
  layers: {
    canvas: [1672, 941], under: `${labDoorDir}/laboratory-interior.png`, frame: `${labDoorDir}/door-frame-layer.png`,
    leaf: `${labDoorDir}/door-leaf-layer.png`, hinge: [636, 439], center: [875, 439], openDeg: 78,
  } satisfies DoorLayers,
};
type Leaf = readonly [x: number, y: number, width: number, height: number, movement: "left" | "right" | "slide"];
export interface DoorTransitionConfig {
  name: string;
  room: string;
  focus: Point; // Source artwork percentages.
  destination: string;
  route: string;
  zoomOnly?: boolean;
  /** Doorway passage: opening rect [x, y, w, h] in artwork %, artwork aspect, final camera scale. */
  doorway?: { rect: readonly [number, number, number, number]; aspect: number; scale: number;
    /** object-position of the score-board art (start frame) and of the destination level art (end frame). */
    from: Point; to: Point;
    /** Optional layered doorway (all layers share one canvas): replaces the masked portal. */
    layers?: DoorLayers };
  destinationLabel?: string;
  lock: Point; // All close-up coordinates use the same 1600 x 900 master shot.
  leaves: readonly Leaf[];
  key?: { width: number; shaftY: number; angle: number };
  light: string;
  release: AudioCue;
  movement: AudioCue;
}
export const DOOR_TRANSITIONS: Record<string, DoorTransitionConfig> = {
  /* Score board -> camera turns toward the glowing Library arch and walks through it into the Library. */
  "1-2": { name: "classroom", room: classroomToLibrary, focus: [82, 48], destination: library, route: "/game/library", zoomOnly: true, destinationLabel: "the Library",
    doorway: { rect: [74.2, 30.8, 18.4, 39.9], aspect: 1672 / 941, scale: 7.2, from: [90, 50], to: [50, 54] },
    lock: [677,518], leaves: [],
    light: "#f8ca79", release: "unlock", movement: "drawer" },
  "2-3": { name: "library", room: "/images/victory/victory-library-to-corridor.png", focus: [82,48], destination: corridor, route: "/game/corridor", zoomOnly: true, destinationLabel: "the Forbidden Corridor",
    lock: [807,498], leaves: [], light: "#c591ff", release: "libraryChains", movement: "libraryDoor" },
  /* Door already unlocked and open on the score screen: push through the opening into the Lab. */
  "3-4": { name: "labDoor", room: LAB_DOOR.layers.frame, focus: [52,47], destination: "/images/laboratory/assets/laboratory-background.png", route: "/game/laboratory", zoomOnly: true, destinationLabel: "the Science Laboratory",
    doorway: { rect: [38.04, 13.5, 28.59, 66.31], aspect: 1672 / 941, scale: 4.6, from: [50, 50], to: [50, 50], layers: LAB_DOOR.layers },
    lock: [805,468], leaves: [], light: "#d4b5ff", release: "unlock", movement: "libraryPlacement" },
  "4-5": { name: "lab", room: "/images/victory/victory-sciencelab-to-maingate.png", focus: [82,48], destination: gateCourt, route: "/escape", zoomOnly: true, destinationLabel: "the Main Gate",
    lock: [794,468], leaves: [], light: "#93f4d0", release: "illuminate", movement: "libraryPlacement" },
  /* Keep the dedicated gate key-turn and door-opening cinematic for the final escape. */
  "5-6": { name: "gate", room: gateCourt, focus: [50,50], destination: school, route: "/results",
    lock: [800,587], leaves: [[553,209,247,605,"left"],[800,207,250,607,"right"]],
    light: "#ffdc94", release: "unlock", movement: "libraryDoor" },
};
/* Inside the Classroom: push to the exit door, close-up key insert + turn, bolt release, the oak door
   swings open in 3D and the camera walks out into the hall that the score board is painted over. */
export const CLASSROOM_EXIT_TRANSITION: DoorTransitionConfig = {
  name: "classroom", room: "/images/classroom-bg-v2.png", focus: [92, 48], destination: classroomToLibrary, route: "/game/classroom",
  destinationLabel: "the school hallway",
  lock: [677, 533], leaves: [[652, 133, 304, 722, "right"]], key: { width: 102, shaftY: 50, angle: 13 },
  light: "#f8ca79", release: "unlock", movement: "libraryDoor",
};
const libDir = "/images/transitions/library-to-corridor/assets";
/**
 * Library -> Corridor door kit. Door layers are registered to door-closed.png (1448 x 1086, from
 * alignment.json); the wide room uses the same size canvas. `inRoom` is where that door sits in
 * the room artwork (the existing in-room door rect), so one camera covers room, door and lock.
 */
export const LIBRARY_DOOR = {
  canvas: [1448, 1086] as const,
  room: "/images/library/assets/library-background.png",
  corridor: "/images/corridor/assets/corridor-background.png",
  closed: `${libDir}/door-closed.png`,
  left: `${libDir}/door-left.png`,
  right: `${libDir}/door-right.png`,
  frame: `${libDir}/doorframe-overlay.png`,
  mask: `${libDir}/doorway-mask.png`,
  beyond: `${libDir}/corridor-through-door.png`,
  lock: `${libDir}/keyhole-closeup.png`,
  key: `${libDir}/library-key-horizontal.png`,
  aperture: [507, 169, 570, 705] as const, // x, y, w, h in door coords
  hinges: [507, 1077] as const,
  keyhole: [793, 562] as const,
  lockCrop: [627, 401, 340, 350] as const,
  inRoom: [1093.96, 348.93, 229.94, 287.25] as const, // room-canvas rect of the door aperture
  openDeg: 72,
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
