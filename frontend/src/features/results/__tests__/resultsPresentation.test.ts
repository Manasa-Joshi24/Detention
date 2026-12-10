import { describe, expect, it } from "vitest";
import type { LeaderboardSnapshot } from "@/types";
import {
  SHIELD_OUTLINE, countPerfectRooms, countUpValue, describeRank, easeOutCubic, insetPolygon,
  laurelLeaves, polygonClipPath, polygonPath, resolveRankState,
} from "../resultsPresentation";

function snapshot(rank: number | null, total = 12): LeaderboardSnapshot {
  return { topEntries: [], totalPlayers: total, currentPlayerRank: rank, currentPlayerEntry: null };
}

describe("shield geometry", () => {
  it("insets a square evenly on every side", () => {
    expect(insetPolygon([[0, 0], [10, 0], [10, 10], [0, 10]], 2)).toEqual([[2, 2], [8, 2], [8, 8], [2, 8]]);
  });

  it("keeps every inset shield layer inside the outline", () => {
    const xs = (pts: readonly (readonly [number, number])[]) => pts.map(([x]) => x);
    const ys = (pts: readonly (readonly [number, number])[]) => pts.map(([, y]) => y);
    for (const d of [8, 11, 15, 27]) {
      const inner = insetPolygon(SHIELD_OUTLINE, d);
      expect(inner).toHaveLength(SHIELD_OUTLINE.length);
      expect(Math.min(...xs(inner))).toBeGreaterThan(Math.min(...xs(SHIELD_OUTLINE)));
      expect(Math.max(...xs(inner))).toBeLessThan(Math.max(...xs(SHIELD_OUTLINE)));
      expect(Math.min(...ys(inner))).toBeGreaterThan(Math.min(...ys(SHIELD_OUTLINE)));
      expect(Math.max(...ys(inner))).toBeLessThan(Math.max(...ys(SHIELD_OUTLINE)));
    }
  });

  it("serialises the outline as an SVG path and a CSS clip-path", () => {
    expect(polygonPath([[0, 0], [4, 0], [4, 4]])).toBe("M0 0L4 0L4 4Z");
    expect(polygonClipPath([[0, 0], [200, 215]], 400, 430)).toBe("polygon(0% 0%,50% 50%)");
  });

  it("lays out laurel leaves along the stem, shrinking towards the tip", () => {
    const leaves = laurelLeaves(7);
    expect(leaves).toHaveLength(7);
    expect(leaves[0].y).toBeGreaterThan(leaves[6].y);
    expect(leaves[0].scale).toBeGreaterThan(leaves[6].scale);
  });
});

describe("score count-up", () => {
  it("starts at zero, rises monotonically and lands exactly on the real score", () => {
    for (const target of [0, 85, 260, 371, 400]) {
      let previous = -1;
      for (let t = -100; t <= 900; t += 25) {
        const value = countUpValue(target, t, 800);
        expect(value).toBeGreaterThanOrEqual(previous);
        expect(value).toBeLessThanOrEqual(target);
        previous = value;
      }
      expect(countUpValue(target, 0, 800)).toBe(0);
      expect(countUpValue(target, 800, 800)).toBe(target);
    }
  });

  it("shows the final score at once with no duration and ignores bad input", () => {
    expect(countUpValue(312, 0, 0)).toBe(312);
    expect(countUpValue(Number.NaN, 900, 800)).toBe(0);
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
    expect(easeOutCubic(.5)).toBeGreaterThan(.5);
  });
});

describe("leaderboard rank", () => {
  it("waits for the server, then shows the real global rank", () => {
    expect(resolveRankState("global", null, false)).toEqual({ kind: "loading", scope: "global" });
    expect(resolveRankState("global", snapshot(3, 57), false)).toEqual({ kind: "ranked", scope: "global", rank: 3, total: 57 });
    expect(describeRank(resolveRankState("global", snapshot(3, 57), false))).toBe("Rank #3 of 57");
  });

  it("reports an unavailable rank instead of inventing one", () => {
    expect(resolveRankState("global", null, true).kind).toBe("unavailable");
    expect(resolveRankState("global", snapshot(null), false).kind).toBe("unavailable");
    expect(describeRank(resolveRankState("global", null, true))).toBe("Global rank unavailable");
    expect(describeRank(resolveRankState("local", null, false))).toBe("Local result");
    expect(resolveRankState("local", snapshot(2, 4), false)).toEqual({ kind: "ranked", scope: "local", rank: 2, total: 4 });
  });
});

describe("summary figures", () => {
  it("counts rooms cleared with full marks", () => {
    expect(countPerfectRooms({ 1: 100, 2: 90, 3: 100, 4: 80 })).toBe(2);
    expect(countPerfectRooms({ 1: 100, 2: 100, 3: 100, 4: 100 })).toBe(4);
  });
});
