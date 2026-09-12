import "fake-indexeddb/auto";
import { describe, it, expect } from "vitest";
import { samples } from "../src/samples";
import { fingerprint } from "../src/importer";
import {
  saveActivity,
  removeActivities,
  loadDeletedActivities,
  restoreActivities,
  loadActivities,
  removeActivity,
  saveBatch,
  readBackup,
  backupData,
} from "../src/storage";
import { union, analyze } from "../src/engine";

describe("persistent activity lifecycle", () => {
  it("saves, reloads, merges and deletes without retaining stale map area", async () => {
    const first = { ...samples[0], id: "db-loop", source: "gpx" as const };
    const second = { ...samples[1], id: "db-outback", source: "gpx" as const };
    await saveActivity(first);
    expect(
      (await loadActivities()).find((a) => a.id === first.id)?.tracks,
    ).toEqual(first.tracks);
    await saveBatch([second]);
    expect(await loadActivities()).toHaveLength(2);
    await removeActivity(first.id);
    const remaining = await loadActivities();
    expect(remaining).toHaveLength(1);
    expect(union(remaining).influenced).toHaveLength(0);
    await removeActivity(second.id);
    expect(await loadActivities()).toHaveLength(0);
  });
  it("updates legacy geometry without changing record identity", async () => {
    const legacy = {
      ...samples[0],
      id: "legacy",
      source: "fit" as const,
      rulesVersion: "0.1",
      visited: [],
      influenced: [],
      loops: 0,
    };
    await saveActivity(legacy);
    const upgraded = (await loadActivities()).find((a) => a.id === "legacy")!;
    expect(upgraded.rulesVersion).toBe("0.7A.2");
    expect(upgraded.fingerprint).toBe(legacy.fingerprint);
    expect(upgraded.influenced).toEqual(samples[0].influenced);
    expect(upgraded.source).toBe("fit");
    await removeActivity(legacy.id);
  });
  it("preserves a manually dated activity identity across backup restore", async () => {
    const original = {
      ...samples[2],
      source: "gpx" as const,
      warnings: ["noDate"],
      fingerprint: await fingerprint(samples[2].tracks, samples[2].date),
    };
    const [restored] = await readBackup(backupData([original]));
    expect(restored.fingerprint).toBe(original.fingerprint);
    expect(restored.warnings).toContain("noDate");
  });
});

it("batch deletion is recoverable after reload and preserves unrelated records", async () => {
  const a = { ...samples[0], id: "batch-a", source: "gpx" as const };
  const b = { ...samples[1], id: "batch-b", source: "fit" as const };
  const c = { ...samples[2], id: "batch-c", source: "tcx" as const };
  await saveBatch([a, b, c]);
  await removeActivities([a.id, b.id, a.id, "missing"]);
  expect((await loadActivities()).map((r) => r.id)).toEqual([c.id]);
  const deleted = await loadDeletedActivities();
  expect(deleted.find((r) => r.id === a.id)?.fingerprint).toBe(a.fingerprint);
  expect(
    JSON.parse(backupData(await loadActivities())).activities,
  ).toHaveLength(1);
  expect(await restoreActivities([a.id, b.id])).toBe(2);
  expect((await loadActivities()).map((r) => r.id).sort()).toEqual([
    a.id,
    b.id,
    c.id,
  ]);
  expect(union(await loadActivities())).toEqual(union([a, b, c]));
  await removeActivities([a.id, b.id, c.id]);
});
it("does not restore duplicates when a deleted run was reimported", async () => {
  const a = { ...samples[0], id: "duplicate-trash", source: "gpx" as const };
  await saveActivity(a);
  await removeActivity(a.id);
  await saveActivity({ ...a, id: "duplicate-active" });
  expect(await restoreActivities([a.id])).toBe(0);
  expect((await loadActivities()).map((r) => r.id)).toEqual([
    "duplicate-active",
  ]);
  await removeActivity("duplicate-active");
});

it("recalculates v0.3 segmented records while preserving original points and identity", async () => {
  const loop = samples[2].tracks[0],
    split = Math.floor(loop.length / 2);
  const tracks = [loop.slice(0, split), loop.slice(split)];
  const old = {
    ...samples[2],
    id: "segmented-legacy",
    source: "gpx" as const,
    tracks,
    rulesVersion: "0.3" as const,
    influenced: [],
    loops: 0,
  };
  await saveActivity(old);
  const migrated = (await loadActivities()).find((a) => a.id === old.id)!;
  expect(migrated.influenced.length).toBeGreaterThan(20);
  expect(migrated.tracks).toEqual(tracks);
  expect(migrated.fingerprint).toBe(old.fingerprint);
  expect(migrated.distanceKm).toBe(analyze(tracks).distanceKm);
  await removeActivity(old.id);
});
