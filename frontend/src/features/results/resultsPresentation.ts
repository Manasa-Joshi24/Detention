/**
 * Pure presentation helpers for the final scoreboard: shield geometry, laurel
 * layout, the score count-up curve and how the leaderboard rank is shown.
 * No React or DOM here so the rules stay unit-testable.
 */
import type { LeaderboardSnapshot, LevelScores } from "@/types";

export type Point = readonly [number, number];

const round = (n: number) => Math.round(n * 100) / 100;

/** The heraldic shield outline (viewBox 0 0 400 430), clockwise in screen space. */
export const SHIELD_OUTLINE: readonly Point[] = [
  [200, 8], [372, 58], [390, 78], [390, 252], [200, 422], [10, 252], [10, 78], [28, 58],
];
export const SHIELD_VIEWBOX = { width: 400, height: 430 } as const;

/** Offsets every edge of a convex, clockwise polygon inwards by `d` units. */
export function insetPolygon(points: readonly Point[], d: number): Point[] {
  const n = points.length;
  const lines = points.map((p, i) => {
    const q = points[(i + 1) % n];
    const dx = q[0] - p[0];
    const dy = q[1] - p[1];
    const len = Math.hypot(dx, dy) || 1;
    return { px: p[0] - (dy / len) * d, py: p[1] + (dx / len) * d, dx, dy };
  });
  return lines.map((a, i) => {
    const b = lines[(i + n - 1) % n];
    const det = b.dx * a.dy - b.dy * a.dx;
    if (det === 0) return [round(a.px), round(a.py)] as const;
    const t = ((a.px - b.px) * a.dy - (a.py - b.py) * a.dx) / det;
    return [round(b.px + b.dx * t), round(b.py + b.dy * t)] as const;
  });
}

export function polygonPath(points: readonly Point[]): string {
  return `M${points.map(([x, y]) => `${x} ${y}`).join("L")}Z`;
}

/** The same outline as a CSS clip-path, for HTML layers stacked on the SVG. */
export function polygonClipPath(points: readonly Point[], width: number, height: number): string {
  return `polygon(${points.map(([x, y]) => `${round((x / width) * 100)}% ${round((y / height) * 100)}%`).join(",")})`;
}

export interface LaurelLeaf { x: number; y: number; angle: number; scale: number }

/**
 * Leaves along a curved laurel stem (viewBox 0 0 60 120), alternating sides and
 * shrinking towards the tip. Drawn for the left branch; the right is mirrored.
 */
export function laurelLeaves(count = 7): LaurelLeaf[] {
  const p0: Point = [44, 116];
  const p1: Point = [2, 80];
  const p2: Point = [24, 6];
  const leaves: LaurelLeaf[] = [];
  for (let i = 0; i < count; i++) {
    const t = 0.1 + (0.86 * i) / Math.max(1, count - 1);
    const mt = 1 - t;
    const x = mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0];
    const y = mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1];
    const tx = 2 * mt * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
    const ty = 2 * mt * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
    const tangent = (Math.atan2(ty, tx) * 180) / Math.PI;
    const side = i % 2 === 0 ? -1 : 1;
    leaves.push({ x: round(x), y: round(y), angle: round(tangent + side * 38), scale: round(1 - t * 0.38) });
  }
  return leaves;
}

export const easeOutCubic = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

/** The displayed score `elapsed` ms into the count-up; lands exactly on target. */
export function countUpValue(target: number, elapsed: number, duration: number): number {
  const safeTarget = Number.isFinite(target) ? Math.max(0, Math.round(target)) : 0;
  if (duration <= 0 || elapsed >= duration) return safeTarget;
  if (elapsed <= 0) return 0;
  return Math.round(safeTarget * easeOutCubic(elapsed / duration));
}

export type RankScope = "global" | "local";
export type RankState =
  | { kind: "loading"; scope: RankScope }
  | { kind: "ranked"; scope: RankScope; rank: number; total: number }
  | { kind: "unavailable"; scope: RankScope };

/**
 * Server sessions wait for the global leaderboard (loading until it answers,
 * unavailable if it fails or has no rank); local sessions read the local board.
 */
export function resolveRankState(
  scope: RankScope,
  snapshot: LeaderboardSnapshot | null,
  failed: boolean,
): RankState {
  if (snapshot && snapshot.currentPlayerRank !== null) {
    return { kind: "ranked", scope, rank: snapshot.currentPlayerRank, total: snapshot.totalPlayers };
  }
  if (scope === "global" && !snapshot && !failed) return { kind: "loading", scope };
  return { kind: "unavailable", scope };
}

/** One sentence for screen readers and the test hook, mirroring the old wording. */
export function describeRank(state: RankState): string {
  if (state.kind === "ranked") return `Rank #${state.rank} of ${state.total}`;
  if (state.kind === "loading") return "Fetching your global rank";
  return state.scope === "global" ? "Global rank unavailable" : "Local result";
}

export function countPerfectRooms(levelScores: LevelScores, max = 100): number {
  return Object.values(levelScores).filter((score) => score >= max).length;
}
