import "fake-indexeddb/auto";
import { describe, it, expect } from "vitest";
import { latLngToCell } from "h3-js";
import {
  familiarity,
  frequencyBand,
  periodActivities,
  frequencyGeoJSON,
  localToday,
} from "../src/familiarity";
import { samples } from "../src/samples";
import { union, areaKm2 } from "../src/engine";
import { activityCity } from "../src/cities";
import {
  saveActivity,
  loadActivities,
  removeActivity,
  restoreActivities,
  readBackup,
  backupData,
} from "../src/storage";
import type { Activity } from "../src/types";
const a = latLngToCell(40, 116, 11),
  b = latLngToCell(40.001, 116, 11),
  c = latLngToCell(40.002, 116, 11);
const run = (id: string, date = "2026-09-11"): Activity => ({
  ...samples[0],
  id,
  date,
  visited: [a, a],
  influenced: [b, b],
  source: "gpx",
});
describe("familiarity map", () => {
  it("maps exact counts to the four shared display bands", () => {
    for (const [count, band] of [
      [1, 0],
      [2, 1],
      [3, 1],
      [4, 1],
      [5, 2],
      [6, 2],
      [7, 2],
      [8, 2],
      [9, 2],
      [10, 3],
      [25, 3],
    ]) {
      expect(frequencyBand(count)).toBe(band);
      const heat = familiarity(
        Array.from({ length: count }, (_, i) => run(String(i))),
      );
      for (const [ids, kind] of [
        [heat.visited, "route"],
        [heat.influenced, "enclosure"],
      ] as const) {
        expect(
          frequencyGeoJSON(ids, heat, kind).features[0].properties,
        ).toMatchObject({ count, band });
      }
    }
  });
  it("counts each route and enclosure once per activity, with separate overlapping meanings", () => {
    const first = run("first"),
      second = { ...run("second"), visited: [b], influenced: [c] };
    const heat = familiarity([first, second]);
    expect(heat.cells.get(a)?.route).toBe(1);
    expect(heat.cells.get(b)).toEqual({
      route: 1,
      enclosure: 1,
      runs: 2,
      lastDate: "2026-09-11",
    });
    expect(heat.visited).toContain(b);
    expect(heat.influenced).not.toContain(b);
    expect(heat.repeated).toEqual([b]);
    expect(heat.peak).toBe(b);
  });
  it("keeps unique area stable as repeat sessions deepen both layers", () => {
    const activities = Array.from({ length: 20 }, (_, i) => run(String(i)));
    const heat = familiarity(activities);
    expect(heat.cells.get(a)?.route).toBe(20);
    expect(heat.cells.get(b)?.enclosure).toBe(20);
    expect(areaKm2([...heat.visited, ...heat.influenced])).toBe(
      areaKm2([
        ...union([activities[0]]).visited,
        ...union([activities[0]]).influenced,
      ]),
    );
    expect(
      frequencyGeoJSON(heat.influenced, heat, "enclosure").features[0]
        .properties?.count,
    ).toBe(20);
  });
  it("includes today and 29 earlier calendar dates, excluding old, future, deleted and duplicate IDs", () => {
    const activities = [
      run("today"),
      run("boundary", "2026-08-13"),
      run("old", "2026-08-12"),
      run("future", "2026-09-12"),
      run("invalid", "bad"),
      { ...run("deleted"), deletedAt: "2026-09-11" },
      run("today"),
    ];
    expect(
      periodActivities(activities, "30d", "2026-09-11").map((a) => a.id),
    ).toEqual(["today", "boundary"]);
    expect(
      periodActivities(activities, "all", "2026-09-11").map((a) => a.id),
    ).toEqual(["today", "boundary", "old"]);
    expect(
      periodActivities([run("leap", "2024-02-01")], "30d", "2024-03-01"),
    ).toHaveLength(1);
  });
  it("derives local calendar dates without shifting across a timezone boundary", () => {
    expect(localToday(new Date(2026, 8, 11, 0, 1))).toBe("2026-09-11");
  });
  it("recomputes after deletion, recovery and backup without storing aggregate state", async () => {
    const originals = [
      {
        ...samples[0],
        id: "heat-a",
        source: "gpx" as const,
        date: "2026-09-10",
      },
      {
        ...samples[0],
        id: "heat-b",
        fingerprint: "other-day",
        source: "gpx" as const,
        date: "2026-09-11",
        tracks: samples[0].tracks.map((t) =>
          t.map((p) => ({ ...p, time: undefined })),
        ),
      },
    ];
    for (const r of originals) await saveActivity(r);
    const current = async () =>
      familiarity(
        periodActivities(
          (await loadActivities()).filter((r) => r.id.startsWith("heat-")),
          "30d",
          "2026-09-11",
        ),
      );
    expect((await current()).cells.get(originals[0].visited[0])?.route).toBe(2);
    await removeActivity("heat-b");
    expect((await current()).cells.get(originals[0].visited[0])?.route).toBe(1);
    await restoreActivities(["heat-b"]);
    expect((await current()).cells.get(originals[0].visited[0])?.route).toBe(2);
    const restored = await readBackup(backupData(originals));
    expect(
      familiarity(restored).cells.get(originals[0].visited[0])?.route,
    ).toBe(2);
    await removeActivity("heat-a");
    await removeActivity("heat-b");
  });
  it("filters cities before counting and handles empty periods", () => {
    const other = {
      ...run("other"),
      city: { id: "other", name: "Other", nameEn: "Other" },
    };
    const activities = [run("beijing"), other].filter(
      (r) => activityCity(r).id !== "other",
    );
    expect(familiarity(activities).cells.get(a)?.route).toBe(1);
    expect(familiarity([])).toMatchObject({
      runCount: 0,
      peak: undefined,
      visited: [],
      influenced: [],
      repeated: [],
    });
  });
  it("public samples show a frequent south loop and lighter north loop, with older history", () => {
    const recent = familiarity(
      periodActivities(samples, "30d", samples[0].date),
    );
    expect(
      Math.max(...[...recent.cells.values()].map((v) => v.enclosure)),
    ).toBe(8);
    expect([...recent.cells.values()].some((v) => v.enclosure === 1)).toBe(
      true,
    );
    expect(periodActivities(samples, "all", samples[0].date).length).toBe(
      recent.runCount + 1,
    );
  });
});
