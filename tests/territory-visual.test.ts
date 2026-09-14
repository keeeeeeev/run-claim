import { describe, it, expect } from "vitest";
import { competition } from "../src/competition";
import { competitionSamples } from "../src/competition-samples";
import { territoryData } from "../src/territory";
import { territoryGeoJSON, territoryOpacity } from "../src/territoryVisual";
const day = "2026-09-14";
describe("territory result rendering", () => {
  it("shows local accumulation for one runner's large and small loops", () => {
    const runs = competitionSamples(day).map((run) => ({
      ...run,
      userId: "a" as const,
    }));
    const data = competition(runs, day);
    const geo = territoryGeoJSON(data, "a", "all");
    const values = geo.features.map((f) => f.properties!.opacity as number);
    expect(Math.max(...values) - Math.min(...values)).toBeGreaterThan(0.2);
    expect(geo.features.every((f) => f.properties!.winner === "a")).toBe(true);
    expect(geo.features.length).toBe(data.cells.size);
  });
  it("preserves winners, shares, ties and filters without emitting activity lines", () => {
    const data = competition(competitionSamples(day), day);
    const before = JSON.stringify([...data.cells]);
    const all = territoryGeoJSON(data, "a", "all");
    expect(new Set(all.features.map((f) => f.properties!.winner))).toEqual(
      new Set(["a", "b"]),
    );
    expect(all.features.every((f) => f.geometry.type === "Polygon")).toBe(true);
    for (const filter of ["mine", "near"] as const) {
      const filtered = territoryData(data, "a", filter);
      const geo = territoryGeoJSON(filtered, "a", filter);
      expect(geo.features.length).toBe(filtered.cells.size);
      for (const f of geo.features) {
        const original = all.features.find(
          (g) => g.properties!.id === f.properties!.id,
        )!;
        const factor =
          filter === "mine" && f.properties!.winner !== "a" ? 0.55 : 1;
        expect(f.properties!.opacity).toBeCloseTo(
          original.properties!.opacity * factor,
        );
      }
    }
    expect(JSON.stringify([...data.cells])).toBe(before);
    const tieRuns = competitionSamples(day).slice(0, 1);
    const tie = competition(
      [...tieRuns, { ...tieRuns[0], id: "tie-copy", userId: "b" }],
      day,
    );
    expect(
      territoryGeoJSON(tie, "a", "all").features.every(
        (f) => f.properties!.winner === "tie",
      ),
    ).toBe(true);
  });
  it("uses a monotonic bounded scale independent of viewport or filtering", () => {
    const values = [0, 0.1, 1, 3, 10, 30, 100, 1000].map((n) =>
      territoryOpacity(n, 10),
    );
    expect(
      values.every(
        (v, i) => v >= 0.22 && v < 0.82 && (!i || v > values[i - 1]),
      ),
    ).toBe(true);
  });
});
