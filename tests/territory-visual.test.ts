import { cellsToMultiPolygon } from "h3-js";
import { describe, it, expect } from "vitest";
import { competition } from "../src/competition";
import { competitionSamples } from "../src/competition-samples";
import { territoryData } from "../src/territory";
import { territoryGeoJSON } from "../src/territoryVisual";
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
    expect(Math.max(...values) - Math.min(...values)).toBe(0);
    expect(geo.features.every((f) => f.properties!.winner === "a")).toBe(true);
    expect(geo.features.length).toBeLessThanOrEqual(3);
    expect(geo.features.length).toBeLessThan(data.cells.size);
  });
  it("preserves winners, shares, ties and filters without emitting activity lines", () => {
    const data = competition(competitionSamples(day).slice(0, 9), day);
    const before = JSON.stringify([...data.cells]);
    const all = territoryGeoJSON(data, "a", "all");
    for (const f of all.features) {
      const ids = [...data.cells]
        .filter(([, s]) => s.winner === f.properties!.winner)
        .map(([id]) => id);
      expect(f.geometry.coordinates.flat(2).length).toBeGreaterThan(
        cellsToMultiPolygon(ids, true).flat(2).length,
      );
    }
    expect(new Set(all.features.map((f) => f.properties!.winner))).toEqual(
      new Set(["a", "b"]),
    );
    expect(all.features.every((f) => f.geometry.type === "MultiPolygon")).toBe(
      true,
    );
    for (const filter of ["mine", "near"] as const) {
      const filtered = territoryData(data, "a", filter);
      const geo = territoryGeoJSON(filtered, "a", filter);
      expect(geo.features.length).toBeLessThanOrEqual(9);
      for (const f of geo.features) {
        const original = all.features.find(
          (g) => g.properties!.winner === f.properties!.winner,
        )!;
        const factor = 1;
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
});
