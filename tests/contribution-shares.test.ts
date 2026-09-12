import { describe, expect, it } from "vitest";
import { latLngToCell } from "h3-js";
import { competition, CONTROL_RULES, shiftDate } from "../src/competition";
import { GEOMETRY_VERSION } from "../src/engine";
import { samples } from "../src/samples";
import type { Activity } from "../src/types";
import type { UserId } from "../src/participants";
const cell = latLngToCell(40, 116, 11);
const today = "2026-09-12";
const run = (userId: UserId, score: number, date = today): Activity => ({
  ...samples[0],
  id: `${userId}-${score}-${date}`,
  userId,
  date,
  visited: [],
  influenced: [cell],
  rulesVersion: GEOMETRY_VERSION,
  faces: [{ id: "face", areaKm2: 3 / score, cells: [cell] }],
});
const spot = (records: Activity[], date = today) =>
  competition(records, date).cells.get(cell)!;
describe("shared territory contributions", () => {
  it("retains all three participants, precise shares and whole percentages totaling 100", () => {
    // Scores are scaled to stay within the default per-face cap; proportions are 46:24:18.
    const s = spot([run("a", 0.46), run("b", 0.24), run("c", 0.18)]);
    expect(s.totalScore).toBeCloseTo(0.88);
    expect(s.participantCount).toBe(3);
    expect(s.leaders).toEqual(["a"]);
    expect(s.winner).toBe("a");
    expect(s.contributions.a!.share).toBeCloseTo(46 / 88);
    expect(s.contributions.b!.share).toBeCloseTo(24 / 88);
    expect(s.contributions.c!.share).toBeCloseTo(18 / 88);
    expect([
      s.contributions.a!.sharePercent,
      s.contributions.b!.sharePercent,
      s.contributions.c!.sharePercent,
    ]).toEqual([52, 27, 21]);
  });
  it("keeps exact ties independent of rounded percentages and input order", () => {
    const records = [run("c", 1), run("b", 1), run("a", 1)];
    const s = spot(records);
    expect(s.winner).toBe("tie");
    expect([...s.leaders].sort()).toEqual(["a", "b", "c"]);
    expect(
      Object.values(s.contributions).every(
        (c) => Math.abs(c!.share - 1 / 3) < 1e-10,
      ),
    ).toBe(true);
    for (const id of ["a", "b", "c"] as const)
      expect(s.contributions[id]!.sharePercent).toBe(
        spot([...records].reverse()).contributions[id]!.sharePercent,
      );
    const near = spot([run("a", 1), run("b", 0.999)]);
    expect(near.contributions.a!.sharePercent).toBe(50);
    expect(near.contributions.b!.sharePercent).toBe(50);
    expect(near.winner).toBe("a");
  });
  it("recomputes shares when records expire, are removed, or are restored", () => {
    const a = run("a", 1, shiftDate(today, -29)),
      b = run("b", 1);
    expect(spot([a, b]).contributions.b!.share).toBe(0.5);
    const expired = spot([a, b], shiftDate(today, 1));
    expect(expired.contributions.a).toBeUndefined();
    expect(expired.contributions.b!.share).toBe(1);
    expect(expired.participantCount).toBe(1);
    expect(spot([b]).contributions.b!.share).toBe(1);
    expect(spot([a, b]).contributions.b!.share).toBe(0.5);
    expect(competition([a, b], shiftDate(today, 30)).cells.size).toBe(0);
    expect(competition([], today).cells.size).toBe(0);
  });
  it("preserves very small non-leading shares and direct precedence without multiplying repeated laps", () => {
    const a = { ...run("a", 1), visited: [cell, cell, cell] },
      b = run("b", 0.00001);
    const before = structuredClone([a, b]);
    const s = spot([a, a, b]);
    expect(s.contributions.a!.score).toBe(CONTROL_RULES.direct);
    expect(s.contributions.a!.route).toBe(1);
    expect(s.contributions.a!.enclosure).toBe(0);
    expect(s.contributions.b!.share).toBeGreaterThan(0);
    expect(s.contributions.b!.sharePercent).toBe(0);
    expect([a, b]).toEqual(before);
  });
});
