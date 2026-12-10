/**
 * Pure (React/DOM-free) logic for the final escape ending:
 * the gate shot timeline, the post-confirmation dream timeline, asset
 * preloading with neutral fallbacks, and the flow controller that owns
 * server confirmation and the single navigation to /results.
 */

/** Gate cinematic length. Lab finalization stays on this boundary (unchanged scoring timing). */
export const FINAL_ESCAPE_DURATION_MS = 5000;
export const FINAL_ESCAPE_REDUCED_DURATION_MS = 850;
/** Dream-to-reality narrative, played only after the escape is confirmed. */
export const DREAM_REVEAL_DURATION_MS = 3500;
export const DREAM_REVEAL_REDUCED_DURATION_MS = 1400;
/** Never hold the player on a black screen waiting for artwork. */
export const FINAL_ESCAPE_PRELOAD_TIMEOUT_MS = 1200;

/**
 * Gate shot boundaries in milliseconds. After the camera crosses the gate
 * (3.4s) there is no look back: the sunlight overexposes into a neutral
 * warm hold while the server confirms the escape.
 */
export const FINAL_ESCAPE_TIMELINE = {
  approach: [0, 800],
  unlock: [800, 1300],
  open: [1300, 2300],
  passThrough: [2300, 3400],
  exposure: [3400, 5000],
} as const satisfies Record<string, readonly [number, number]>;

/** Dream shots, relative to the moment the escape is confirmed (or the gate ends, if later). */
export const DREAM_REVEAL_TIMELINE = {
  dissolve: [0, 500],
  wakeUp: [500, 1400],
  calmReveal: [1400, 3000],
  toResults: [3000, 3500],
} as const satisfies Record<string, readonly [number, number]>;

export type FinalEscapeShot = keyof typeof FINAL_ESCAPE_TIMELINE;
export type DreamRevealShot = keyof typeof DREAM_REVEAL_TIMELINE;

/** Timed sound cues, relative to the start of gate playback. */
export const FINAL_ESCAPE_CUES = [
  { at: FINAL_ESCAPE_TIMELINE.unlock[0], cue: "unlock" },
  { at: FINAL_ESCAPE_TIMELINE.open[0], cue: "libraryDoor" },
] as const;

/** Every image the ending may show. No school, homepage or old victory art. */
export const FINAL_ESCAPE_ASSETS = {
  plate: "/images/final-escape/gate-clean.webp",
  dreamTransition: "/images/final-escape/dream-ending/dream-transition.webp",
  wakeUp: "/images/final-escape/dream-ending/bedroom-wakeup.webp",
  bedroom: "/images/final-escape/dream-ending/bedroom-reveal.webp",
  resultsBackground: "/images/final-escape/dream-ending/results-background.webp",
} as const;

export const RESULTS_BACKGROUND = FINAL_ESCAPE_ASSETS.resultsBackground;

export type FinalEscapeAssetKey = keyof typeof FINAL_ESCAPE_ASSETS;
/** ready = decoded; slow = still loading after the timeout (keep using it); missing = failed to load. */
export type FinalEscapeAssetState = "ready" | "slow" | "missing";
export type FinalEscapeAssetStatus = Record<FinalEscapeAssetKey, FinalEscapeAssetState>;

export function getFinalEscapeDuration(reduced: boolean): number {
  return reduced ? FINAL_ESCAPE_REDUCED_DURATION_MS : FINAL_ESCAPE_DURATION_MS;
}

export function getDreamRevealDuration(reduced: boolean): number {
  return reduced ? DREAM_REVEAL_REDUCED_DURATION_MS : DREAM_REVEAL_DURATION_MS;
}

function shotIn<T extends Record<string, readonly [number, number]>>(timeline: T, ms: number): keyof T | "done" {
  for (const [shot, [, end]] of Object.entries(timeline)) {
    if (ms < end) return shot as keyof T;
  }
  return "done";
}

export const shotAt = (elapsedMs: number) => shotIn(FINAL_ESCAPE_TIMELINE, elapsedMs);
export const dreamShotAt = (elapsedMs: number) => shotIn(DREAM_REVEAL_TIMELINE, elapsedMs);

/* ------------------------------------------------------------------ */
/* Camera & gate motion curves (t in seconds, continuous & C1-smooth). */
/* ------------------------------------------------------------------ */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeInOutCubic = (u: number) => { const x = clamp01(u); return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2; };
const easeOutCubic = (u: number) => 1 - (1 - clamp01(u)) ** 3;

/** [time s, forward travel as a fraction of the perspective distance, velocity /s] */
const DOLLY_KNOTS: readonly (readonly [number, number, number])[] = [
  [0, 0, 0],
  [0.8, 0.11, 0.1],
  [1.3, 0.15, 0.05],
  [2.3, 0.33, 0.32],
  [3.4, 0.9, 0.22],
  [4.0, 0.95, 0.03],
  [5.0, 0.97, 0],
];

/** Forward camera travel (0 = at the gate approach, ~1 = through the gate plane). */
export function cameraDolly(t: number): number {
  if (t <= DOLLY_KNOTS[0][0]) return 0;
  for (let i = 1; i < DOLLY_KNOTS.length; i += 1) {
    const [t1, p1, v1] = DOLLY_KNOTS[i];
    if (t > t1) continue;
    const [t0, p0, v0] = DOLLY_KNOTS[i - 1];
    const h = t1 - t0;
    const s = (t - t0) / h;
    const s2 = s * s; const s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * h * v0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * h * v1;
  }
  return DOLLY_KNOTS[DOLLY_KNOTS.length - 1][1];
}

export const GATE_OPEN_ANGLE = 99;

/** Hinge angle of one gate leaf in degrees; `delay` staggers the second leaf. */
export function gateLeafAngle(t: number, delay = 0): number {
  const start = 1.3 + delay;
  if (t < 1.16 + delay) return 0;
  if (t < start) return 1.2 * easeOutCubic((t - 1.16 - delay) / (start - 1.16 - delay)); // latch release play
  if (t < 2.35 + delay) return 1.2 + 91.8 * easeInOutCubic((t - start) / (1.05));
  return 93 + (GATE_OPEN_ANGLE - 93) * easeOutCubic((t - 2.35 - delay) / 0.9);
}

export type ImageLoader = (src: string) => Promise<void>;

/**
 * Load and decode every cinematic plate. Missing or slow assets never block:
 * a failed asset is reported as `missing` so the scene paints its gradient
 * fallback; a slow one as `slow` so playback can start while it finishes.
 */
export async function preloadFinalEscapeAssets(
  load: ImageLoader,
  timeoutMs = FINAL_ESCAPE_PRELOAD_TIMEOUT_MS,
): Promise<FinalEscapeAssetStatus> {
  const keys = Object.keys(FINAL_ESCAPE_ASSETS) as FinalEscapeAssetKey[];
  const settled = await Promise.all(keys.map(key => new Promise<FinalEscapeAssetState>(resolve => {
    const timer = setTimeout(() => resolve("slow"), timeoutMs);
    load(FINAL_ESCAPE_ASSETS[key]).then(
      () => { clearTimeout(timer); resolve("ready"); },
      () => { clearTimeout(timer); resolve("missing"); },
    );
  })));
  return Object.fromEntries(keys.map((key, i) => [key, settled[i]])) as FinalEscapeAssetStatus;
}

export interface EscapeConfirmation { ok: boolean; error?: string }

/**
 * Phases of the ending, owned by one controller:
 * - lab:    idle → gate → holding (confirming) → dream → finished
 * - legacy: idle → confirming → gate → dream → finished
 * Failure returns to idle (the closed gate, with error and retry).
 */
export type EscapeFlowPhase = "idle" | "confirming" | "gate" | "holding" | "dream" | "finished";
export type EscapeFlowVariant = "lab" | "legacy";

export interface EscapeFlowHandlers {
  /** Server-authoritative confirmation (finalizeServerEscapeAction). */
  confirm: () => Promise<EscapeConfirmation>;
  /** The only route change of the ending; called at most once. */
  navigate: () => void;
  onFailed?: (error?: string) => void;
}

export function createEscapeFlow(variant: EscapeFlowVariant, onPhase: (phase: EscapeFlowPhase) => void) {
  let phase: EscapeFlowPhase = "idle";
  let handlers: EscapeFlowHandlers | null = null;
  let attached = true;
  let skipRequested = false;
  let confirmed = false;
  let navigated = false;

  const set = (next: EscapeFlowPhase) => {
    if (phase === next) return;
    phase = next;
    if (attached) onPhase(next);
  };

  const finish = () => {
    if (navigated || !confirmed || !attached || !handlers) return;
    navigated = true;
    set("finished");
    handlers.navigate();
  };

  const toDream = () => (skipRequested ? finish() : set("dream"));

  async function confirm(): Promise<boolean> {
    if (!handlers) return false;
    let result: EscapeConfirmation;
    try {
      result = await handlers.confirm();
    } catch (error) {
      result = { ok: false, error: error instanceof Error ? error.message : undefined };
    }
    if (!attached) return false; // unmounted: drop stale results
    if (result.ok) {
      confirmed = true;
      return true;
    }
    skipRequested = false;
    set("idle");
    handlers.onFailed?.(result.error);
    return false;
  }

  return {
    get phase() { return phase; },
    get confirmed() { return confirmed; },
    configure(next: EscapeFlowHandlers) { handlers = next; },
    /** (Re)attach on mount. A route kept alive after the ending comes back at the closed gate. */
    attach() {
      attached = true;
      if (phase === "finished") {
        navigated = false;
        confirmed = false;
        skipRequested = false;
        set("idle");
      }
    },
    /** Ignore late confirmations and never navigate after unmount. */
    detach() { attached = false; },

    /** Player pressed the gate button. Duplicate presses are ignored. */
    async start(): Promise<void> {
      if (phase !== "idle" || navigated) return;
      skipRequested = false;
      if (variant === "lab") { set("gate"); return; }
      set("confirming");
      if (await confirm()) set("gate");
    },

    /** The gate cinematic reached its end (or was skipped). */
    async gateComplete(): Promise<void> {
      if (phase !== "gate") return;
      if (variant === "legacy" || confirmed) { toDream(); return; }
      set("holding");
      if (await confirm()) toDream();
    },

    /** The dream narrative finished. */
    dreamComplete(): void {
      if (phase === "dream") finish();
    },

    /** Skip whatever is playing; still requires confirmation before results. */
    skip(): void {
      if (phase === "gate") { skipRequested = true; void this.gateComplete(); return; }
      if (phase === "holding") { skipRequested = true; return; }
      if (phase === "dream") finish();
    },
  };
}

export type EscapeFlow = ReturnType<typeof createEscapeFlow>;
