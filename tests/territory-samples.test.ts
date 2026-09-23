import { describe, expect, it } from "vitest";
import { territorySamples } from "../src/territory-samples";
import { competition, shiftDate } from "../src/competition";
import { territoryData } from "../src/territory";
import { competitionSamples } from "../src/competition-samples";

describe("Beijing territory examples", () => {
  it("keeps a bounded three-runner demo with three leaders and shared participation", () => {
    const day = "2026-09-23";
    const records = territorySamples(day);
    expect(records).toHaveLength(22);
    expect(new Set(records.map((r) => r.userId))).toEqual(
      new Set(["a", "b", "c"]),
    );
    expect(new Set(records.map((r) => r.id)).size).toBe(22);
    expect(new Set(records.map((r) => r.city?.id)).size).toBe(1);
    expect(
      records.every(
        (r) =>
          r.source === "sample" &&
          r.visited.length > 0 &&
          r.influenced.length > 0,
      ),
    ).toBe(true);
    const result = competition(records, day);
    expect(new Set([...result.cells.values()].map((s) => s.winner))).toEqual(
      new Set(["a", "b", "c"]),
    );
    expect(
      [...result.cells.values()].some((s) => s.participantCount === 3),
    ).toBe(true);
    expect(
      [...territoryData(result, "a", "mine").cells.values()].some(
        (s) => s.winner === "c",
      ),
    ).toBe(true);
    expect(territoryData(result, "a", "near").cells.size).toBeGreaterThan(0);
    expect(competition(records, shiftDate(day, 31)).cells.size).toBe(0);
  });
  it("moves fictional dates with today and leaves the standard Lab scenario unchanged", () => {
    const labBefore = competitionSamples("2026-09-23");
    const a = territorySamples("2026-09-23"),
      b = territorySamples("2026-09-24");
    expect(a.map((r) => r.id)).toEqual(b.map((r) => r.id));
    expect(a.map((r) => shiftDate(r.date, 1))).toEqual(b.map((r) => r.date));
    expect(competitionSamples("2026-09-23")).toEqual(labBefore);
    expect(labBefore).toHaveLength(24);
  });
});
