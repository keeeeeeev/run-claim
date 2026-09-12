import "fake-indexeddb/auto";
import { describe, it, expect } from "vitest";
import { latLngToCell } from "h3-js";
import {
  competition,
  controlGeoJSON,
  enclosureWeight,
  shiftDate,
} from "../src/competition";
import { competitionSamples } from "../src/competition-samples";
import { samples } from "../src/samples";
import { sameActivity } from "../src/importer";
import { activityUser } from "../src/participants";
import { mapCity, defaultCity, resolveCity } from "../src/cities";
import { areaKm2 } from "../src/engine";
import {
  saveBatch,
  loadActivities,
  removeActivity,
  restoreActivities,
  readBackup,
  backupData,
  removeActivities,
} from "../src/storage";
import type { Activity } from "../src/types";
const x = latLngToCell(40, 116, 11),
  y = latLngToCell(40.001, 116, 11),
  z = latLngToCell(40.002, 116, 11);
const run = (
  id: string,
  userId: Activity["userId"] = "a",
  date = "2026-09-11",
): Activity => ({
  ...samples[0],
  source: "gpx",
  id,
  userId,
  date,
  visited: [x, x],
  influenced: [x, y, y],
  faces: [{ id: "test-face", areaKm2: 0.1, cells: [y] }],
});
describe("local competition", () => {
  it("weights direct passage above interior and dilutes large enclosures", () => {
    expect(enclosureWeight(0.1)).toBe(3);
    expect(enclosureWeight(1)).toBe(3);
    expect(enclosureWeight(20)).toBe(0.15);
    const data = competition(
      [
        run("a"),
        {
          ...run("b", "b"),
          visited: [],
          influenced: [x],
          faces: [{ id: "face", areaKm2: 0.1, cells: [x] }],
        },
      ],
      "2026-09-11",
    );
    expect(data.cells.get(x)?.winner).toBe("a");
    expect(data.cells.get(x)?.contributions.a).toMatchObject({
      route: 1,
      enclosure: 0,
      score: 10,
    });
    expect(data.cells.get(y)?.contributions.a).toMatchObject({
      route: 0,
      enclosure: 1,
      score: 3,
    });
  });
  it("counts one recording once per spot, keeps sessions, active days and distance distinct", () => {
    const a = run("a"),
      b = run("b");
    const data = competition([a, a, b], "2026-09-11");
    expect(data.runCount).toBe(2);
    expect(data.summaries.a.days.size).toBe(1);
    expect(data.summaries.a.distanceKm).toBe(2 * a.distanceKm);
    expect(data.cells.get(x)?.contributions.a?.route).toBe(2);
    expect(data.summaries.a.areaKm2).toBeCloseTo(areaKm2([x, y]), 10);
  });
  it("small loop repetitions lead inside overlap while the larger loop retains the exterior", () => {
    const large = Array.from({ length: 4 }, (_, i) => ({
      ...run(`a${i}`),
      visited: [x],
      influenced: [y, z],
      faces: [{ id: "face", areaKm2: 5, cells: [y, z] }],
    }));
    const small = Array.from({ length: 20 }, (_, i) => ({
      ...run(`b${i}`, "b"),
      visited: [y],
      influenced: [z],
      faces: [{ id: "face", areaKm2: 0.2, cells: [z] }],
    }));
    const data = competition([...large, ...small], "2026-09-11");
    expect(data.cells.get(x)?.winner).toBe("a");
    expect(data.cells.get(y)?.winner).toBe("b");
    expect(data.cells.get(z)?.winner).toBe("b");
    const sample = competition(competitionSamples("2026-09-11"), "2026-09-11");
    expect(sample.summaries.a.runs).toBe(4);
    expect(sample.summaries.b.runs).toBe(20);
    expect(sample.summaries.a.areaKm2).toBeGreaterThan(0);
    expect(sample.summaries.b.areaKm2).toBeGreaterThan(0);
  });
  it("ties explicitly, expires on calendar boundaries and ignores future/deleted records", () => {
    const data = competition([run("a"), run("b", "b")], "2026-09-11");
    expect(data.cells.get(x)?.winner).toBe("tie");
    expect(data.tiedAreaKm2).toBeCloseTo(areaKm2([x, y]), 10);
    expect(data.summaries.a.areaKm2).toBe(0);
    const records = [
      run("first", "a", "2026-08-13"),
      run("old", "b", "2026-08-12"),
      run("future", "c", "2026-09-12"),
      { ...run("deleted"), deletedAt: "2026-09-11" },
    ];
    expect(competition(records, "2026-09-11").runCount).toBe(1);
    expect(
      competition(competitionSamples("2026-09-11"), shiftDate("2026-09-11", 30))
        .cells.size,
    ).toBe(0);
    expect(shiftDate("2024-02-28", 1)).toBe("2024-02-29");
  });
  it("exports only aggregate area identities and winners to the competition map", () => {
    const features = controlGeoJSON(
      competition([run("private-name")], "2026-09-11"),
    ).features;
    expect(features).toHaveLength(2);
    expect(features.every((f) => f.geometry.type === "Polygon")).toBe(true);
    expect(features.find((f) => f.properties?.id === x)?.properties).toEqual({
      id: x,
      winner: "a",
    });
    expect(JSON.stringify(features)).not.toContain("private-name");
  });
  it("scopes duplicates to a participant and maps legacy runs to A", () => {
    expect(activityUser({ ...run("legacy"), userId: undefined })).toBe("a");
    expect(
      sameActivity(run("a"), { ...run("legacy"), userId: undefined }),
    ).toBe(true);
    expect(sameActivity(run("a"), run("b", "b"))).toBe(false);
    expect(sameActivity(run("b", "b"), run("second", "b"))).toBe(true);
  });
  it("retains participant assignment through backup and recovery, recalculating winners", async () => {
    const records = [
      {
        ...samples[0],
        id: "comp-a",
        source: "gpx" as const,
        userId: "a" as const,
      },
      {
        ...samples[0],
        id: "comp-b",
        source: "gpx" as const,
        userId: "b" as const,
      },
    ];
    await saveBatch(records);
    const current = async () =>
      competition(
        (await loadActivities()).filter((r) => r.id.startsWith("comp-")),
        "2026-09-11",
      );
    expect((await current()).cells.get(records[0].visited[0])?.winner).toBe(
      "tie",
    );
    await removeActivity("comp-b");
    expect((await current()).cells.get(records[0].visited[0])?.winner).toBe(
      "a",
    );
    expect(await restoreActivities(["comp-b"])).toBe(1);
    expect((await current()).runCount).toBe(2);
    const restored = await readBackup(backupData(records));
    expect(restored.map(activityUser)).toEqual(["a", "b"]);
    expect(
      competition(restored, "2026-09-11").cells.get(records[0].visited[0])
        ?.winner,
    ).toBe("tie");
    await expect(
      readBackup(
        backupData([
          { ...records[0], userId: "invalid" } as unknown as Activity,
        ]),
      ),
    ).rejects.toThrow();
    expect(
      activityUser(
        (
          await readBackup(backupData([{ ...records[0], userId: undefined }]))
        )[0],
      ),
    ).toBe("a");
    await removeActivities(records.map((r) => r.id));
  });
  it("selects one map city while history retains an all-city preference", () => {
    const a = { ...run("a"), city: resolveCity("Beijing") },
      b = { ...run("b", "b", "2026-09-10"), city: resolveCity("Shanghai") };
    expect(mapCity([a, b], "all")).toBe(a.city.id);
    expect(defaultCity([a, b], "all")).toBe("all");
    expect(mapCity([a, b], b.city.id)).toBe(b.city.id);
    expect(mapCity([], "all")).toBe("");
    expect(
      competition(
        [a, b].filter((r) => r.city.id === mapCity([a, b], "all")),
        "2026-09-11",
      ).summaries.b.runs,
    ).toBe(0);
  });
});
