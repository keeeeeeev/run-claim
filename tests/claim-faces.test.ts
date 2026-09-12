import "fake-indexeddb/auto";
import { describe, it, expect } from "vitest";
import { latLngToCell } from "h3-js";
import { analyze, GEOMETRY_VERSION } from "../src/engine";
import {
  activityContributions,
  competition,
  CONTROL_RULES,
  shiftDate,
} from "../src/competition";
import {
  buildClaimScenario,
  claimScenarios,
  claimPoint,
  claimRectangle,
  scenarioActivity,
} from "../src/claim-scenarios";
import {
  saveActivity,
  loadActivities,
  removeActivity,
  restoreActivities,
  readBackup,
  backupData,
  loadDeletedActivities,
} from "../src/storage";
import { sameActivity } from "../src/importer";
import type { Activity } from "../src/types";
const today = "2026-09-12";
const cell = (x: number, y: number) => {
  const p = claimPoint(x, y);
  return latLngToCell(p.lat, p.lon, 11);
};
describe("per-face Claim regression suite", () => {
  it("does not dilute a small face when a large face occurs in the same recording", () => {
    const mixed = buildClaimScenario("mixed-loops", today)[0];
    const smallOnly = scenarioActivity(
      "small-alone",
      [claimRectangle(3000, 0, 450, 450)],
      "a",
      today,
    );
    const smallCell = cell(3200, 200),
      largeCell = cell(1000, 1000);
    const scores = activityContributions(mixed);
    expect(
      mixed.faces!.filter((f) => f.cells.includes(smallCell)),
    ).toHaveLength(1);
    expect(
      mixed.faces!.find((f) => f.cells.includes(smallCell))!.areaKm2,
    ).toBeCloseTo(0.2025, 2);
    expect(scores.get(smallCell)?.score).toBe(3);
    expect(scores.get(smallCell)?.score).toBe(
      activityContributions(smallOnly).get(smallCell)?.score,
    );
    expect(scores.get(largeCell)!.score).toBeLessThan(0.7);
    expect(mixed.faces!.length).toBeGreaterThanOrEqual(2);
  });
  it("preserves union coverage and assigns every enclosed cell to a face without route cells", () => {
    for (const scenario of claimScenarios)
      for (const run of buildClaimScenario(scenario.id, today)) {
        expect([...new Set(run.faces!.flatMap((f) => f.cells))].sort()).toEqual(
          [...run.influenced].sort(),
        );
        expect(
          run.faces!.every(
            (f) =>
              f.areaKm2 > 0 && f.cells.every((c) => !run.visited.includes(c)),
          ),
        ).toBe(true);
        expect(activityContributions(run).size).toBe(
          new Set([...run.visited, ...run.influenced]).size,
        );
      }
  });
  it("retains the small face score under tighter parameters, independent of route cells", () => {
    const run = buildClaimScenario("mixed-loops", today)[0];
    const params = { ...CONTROL_RULES, interiorMax: 2, referenceKm2: 0.1 };
    const face = run.faces!.find((f) => f.cells.includes(cell(3200, 200)))!;
    expect(
      activityContributions(run, params).get(cell(3200, 200))!.score,
    ).toBeCloseTo(0.2 / face.areaKm2, 10);
    const withRoute = { ...run, visited: [...run.visited, cell(3200, 200)] };
    expect(
      activityContributions(withRoute, params).get(cell(3200, 200))!.score,
    ).toBe(10);
    expect(face.areaKm2).toBe(
      run.faces!.find((f) => f.id === face.id)!.areaKm2,
    );
  });
  it("takes the maximum overlapping face once, regardless of face order or duplicated faces", () => {
    const run = buildClaimScenario("mixed-loops", today)[0],
      target = cell(3200, 200);
    const overlap = {
      ...run,
      faces: [
        { id: "large", areaKm2: 5, cells: [target] },
        { id: "small", areaKm2: 0.2, cells: [target] },
      ],
      influenced: [target],
      visited: [],
    };
    for (const faces of [
      overlap.faces,
      [...overlap.faces].reverse(),
      [...overlap.faces, ...overlap.faces],
    ]) {
      const data = competition([{ ...overlap, faces }], today);
      expect(data.cells.get(target)?.contributions.a).toMatchObject({
        score: 3,
        enclosure: 1,
        route: 0,
      });
    }
  });
  it("nodes partially overlapping loops and figure-eight into independent faces", () => {
    const overlap = buildClaimScenario("overlap", today)[0];
    const probes = [cell(400, 400), cell(1200, 1200), cell(2000, 2000)];
    const faceIds = probes.map(
      (c) => overlap.faces!.find((f) => f.cells.includes(c))!.id,
    );
    expect(new Set(faceIds).size).toBe(3);
    const eight = buildClaimScenario("figure-eight", today)[0];
    expect(
      eight.faces!.filter(
        (f) =>
          f.cells.includes(cell(-400, 0)) || f.cells.includes(cell(400, 0)),
      ),
    ).toHaveLength(2);
  });
  it("supports repeat sessions, direct passage, a stem, ties and exact expiry with actual geometry", () => {
    const center = cell(875, 875);
    for (const id of ["nested-once", "nested-repeat"] as const) {
      const d = competition(buildClaimScenario(id, today), today);
      expect(d.cells.get(center)?.winner).toBe("b");
      expect(d.cells.get(cell(1800, 1800))?.winner).toBe("a");
    }
    const laps = competition(buildClaimScenario("laps-sessions", today), today);
    expect(laps.cells.get(center)?.contributions.a?.enclosure).toBe(1);
    expect(laps.cells.get(center)?.contributions.b?.enclosure).toBe(20);
    expect(laps.summaries.a.distanceKm).toBeCloseTo(
      laps.summaries.b.distanceKm,
      6,
    );
    expect(laps.summaries.a.days.size).toBe(1);
    expect(laps.summaries.b.days.size).toBe(20);
    const direct = competition(
      buildClaimScenario("direct-interior", today),
      today,
    );
    expect(direct.cells.get(center)?.winner).toBe("a");
    expect(direct.cells.get(center)?.contributions.a?.route).toBe(20);
    const stem = activityContributions(
      buildClaimScenario("outback-loop", today)[0],
    );
    expect(stem.get(cell(-500, 0))?.kind).toBe("route");
    expect(stem.get(cell(200, 200))?.kind).toBe("enclosure");
    expect(
      competition(buildClaimScenario("tie", today), today).cells.get(center)
        ?.winner,
    ).toBe("tie");
    const expiring = buildClaimScenario("expiry", today);
    expect(competition(expiring, today).cells.get(center)?.winner).toBe("tie");
    expect(
      competition(expiring, shiftDate(today, 1)).cells.get(center)?.winner,
    ).toBe("b");
  });
  it("deduplicates repeated exact geometry, including reversed traversal, without score changes", () => {
    const track = claimRectangle(0, 0, 2200, 2200);
    const once = analyze([track]),
      twice = analyze([[...track, ...track.slice(1)]]),
      reverse = analyze([[...track].reverse()]);
    for (const result of [twice, reverse]) {
      const target = cell(1000, 1000);
      expect(
        result.faces.find((f) => f.cells.includes(target))!.areaKm2,
      ).toBeCloseTo(
        once.faces.find((f) => f.cells.includes(target))!.areaKm2,
        8,
      );
      expect(result.influenced.sort()).toEqual(once.influenced.sort());
    }
  });
  it("keeps repaired short gaps as faces without bridging long gaps or separate activities", () => {
    const ring = claimRectangle(0, 0, 500, 500),
      center = cell(250, 250);
    const short = [...ring.slice(0, -1), claimPoint(0, 10)];
    const long = ring.filter(
      (p) => p.lat > claimPoint(0, 100).lat || p.lon > claimPoint(0, 0).lon,
    );
    expect(analyze([short]).faces.some((f) => f.cells.includes(center))).toBe(
      true,
    );
    expect(analyze([long]).faces.some((f) => f.cells.includes(center))).toBe(
      false,
    );
    const middle = Math.floor(ring.length / 2);
    expect(analyze([ring.slice(0, middle + 1)]).faces).toHaveLength(0);
    expect(analyze([ring.slice(middle)]).faces).toHaveLength(0);
    expect(
      analyze([ring.slice(0, middle + 1), ring.slice(middle)]).faces.some((f) =>
        f.cells.includes(center),
      ),
    ).toBe(true);
  });
  it("rejects invalid experiments and never mutates defaults or input records", () => {
    const run = buildClaimScenario("mixed-loops", today)[0],
      before = JSON.stringify(run);
    for (const bad of [
      { direct: 2 },
      { interiorMax: 10 },
      { referenceKm2: 0 },
      { direct: Infinity },
      { interiorMax: NaN },
      { windowDays: 31 },
    ])
      expect(() =>
        competition([run], today, {
          ...CONTROL_RULES,
          ...bad,
        } as typeof CONTROL_RULES),
      ).toThrow();
    competition([run], today, {
      ...CONTROL_RULES,
      interiorMax: 2,
      referenceKm2: 0.5,
    });
    expect(CONTROL_RULES.interiorMax).toBe(3);
    expect(JSON.stringify(run)).toBe(before);
  });
  it("upgrades old active and recovered records; ignores forged face data in backups", async () => {
    const fresh = buildClaimScenario("mixed-loops", today)[0];
    const old: Activity = {
      ...fresh,
      id: "face-migration",
      source: "gpx",
      rulesVersion: "0.4",
      faces: undefined,
      name: "Keep my title",
    };
    await saveActivity(old);
    const loaded = (await loadActivities()).find((a) => a.id === old.id)!;
    expect(loaded.rulesVersion).toBe(GEOMETRY_VERSION);
    expect(loaded.faces).toEqual(fresh.faces);
    expect(loaded.tracks).toEqual(old.tracks);
    expect(loaded.distanceKm).toBe(old.distanceKm);
    expect(loaded.fingerprint).toBe(old.fingerprint);
    expect(loaded.name).toBe(old.name);
    expect(sameActivity(loaded, old)).toBe(true);
    expect(activityContributions(old).get(cell(3200, 200))?.score).toBe(3);
    await saveActivity({ ...old, id: "face-trash" });
    await removeActivity("face-migration");
    await removeActivity("face-trash");
    expect(
      (await loadDeletedActivities()).find((a) => a.id === "face-trash")?.faces,
    ).toBeUndefined();
    expect(await restoreActivities(["face-trash"])).toBe(1);
    expect(
      (await loadActivities()).find((a) => a.id === "face-trash")?.faces,
    ).toEqual(fresh.faces);
    const backup = JSON.parse(backupData([loaded]));
    expect(backup.activities[0].faces).toBeUndefined();
    backup.activities[0].faces = [
      { id: "forged", areaKm2: 0.001, cells: ["fake"] },
    ];
    const [restored] = await readBackup(JSON.stringify(backup));
    expect(restored.faces).toEqual(fresh.faces);
    expect(activityContributions(restored).get(cell(3200, 200))?.score).toBe(3);
    await removeActivity("face-trash");
  });
});
