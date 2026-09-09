import "fake-indexeddb/auto";
import { describe, it, expect } from "vitest";
import { samples } from "../src/samples";
import { fingerprint } from "../src/importer";
import {
  saveActivity,
  loadActivities,
  removeActivity,
  saveBatch,
  readBackup,
  backupData,
} from "../src/storage";
import { union } from "../src/engine";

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
  it("preserves a manually dated activity identity across backup restore", async () => {
    const original = {
      ...samples[2],
      source: "gpx" as const,
      warnings: ["noDate"],
      fingerprint: await fingerprint(samples[2].tracks, "2026-09-05"),
    };
    const [restored] = await readBackup(backupData([original]));
    expect(restored.fingerprint).toBe(original.fingerprint);
    expect(restored.warnings).toContain("noDate");
  });
});
