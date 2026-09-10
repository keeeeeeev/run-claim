import "fake-indexeddb/auto";
import { describe, it, expect } from "vitest";
import {
  activityName,
  periodForHour,
  suggestedName,
  withCustomName,
} from "../src/activity-names";
import { samples } from "../src/samples";
import { parseGPX, sameActivity } from "../src/importer";
import {
  saveActivity,
  renameActivity,
  loadActivities,
  removeActivity,
  restoreActivities,
  readBackup,
  backupData,
} from "../src/storage";
import { readFileSync } from "node:fs";

describe("activity names", () => {
  it("uses explicit time-of-day boundaries", () => {
    expect(
      [0, 4, 5, 11, 12, 16, 17, 21, 22, 23, NaN].map(periodForHour),
    ).toEqual([
      "night",
      "night",
      "morning",
      "morning",
      "afternoon",
      "afternoon",
      "evening",
      "evening",
      "night",
      "night",
      "run",
    ]);
  });
  it("uses the first valid start time in device local time and falls back without time", () => {
    const morning = new Date(2026, 8, 11, 6, 30).toISOString();
    expect(
      suggestedName([
        [
          { lat: 40, lon: 116, time: "invalid" },
          { lat: 40, lon: 116, time: morning },
        ],
      ]),
    ).toBe("morning");
    expect(suggestedName([[{ lat: 40, lon: 116 }]])).toBe("run");
  });
  it("gives new imports a bilingual default instead of an export filename or embedded title", async () => {
    const a = await parseGPX(
      readFileSync("public/samples/forest-loop.gpx", "utf8"),
      "12345678.gpx",
    );
    expect(a.automaticName).toBeDefined();
    expect(activityName({ ...a, automaticName: "evening" }, "en")).toBe(
      "Evening Run",
    );
    expect(activityName({ ...a, automaticName: "evening" }, "zh")).toBe("夜跑");
  });
  it("preserves existing titles and removes translated/default overrides on manual edits", () => {
    expect(
      activityName(
        { ...samples[0], name: "Old title", nameEn: undefined },
        "en",
      ),
    ).toBe("Old title");
    const renamed = withCustomName(
      { ...samples[0], automaticName: "morning" },
      "  河边轻松跑  ",
    );
    expect(activityName(renamed, "en")).toBe("河边轻松跑");
    expect(activityName(renamed, "zh")).toBe("河边轻松跑");
    expect(() => withCustomName(renamed, "  ")).toThrow();
    expect(() => withCustomName(renamed, "x".repeat(101))).toThrow();
  });
  it("persists rename without changing identity, geometry or recovery", async () => {
    const original = {
      ...samples[0],
      id: "rename-test",
      source: "gpx" as const,
      automaticName: "morning" as const,
    };
    await saveActivity(original);
    const renamed = await renameActivity(original.id, "My river run");
    expect(sameActivity(original, renamed)).toBe(true);
    expect(renamed.tracks).toEqual(original.tracks);
    expect(renamed.visited).toEqual(original.visited);
    expect(
      (await loadActivities()).find((a) => a.id === original.id)?.name,
    ).toBe("My river run");
    await removeActivity(original.id);
    await expect(renameActivity(original.id, "Resurrect")).rejects.toThrow(
      "recordUnavailable",
    );
    await restoreActivities([original.id]);
    expect(
      (await loadActivities()).find((a) => a.id === original.id)?.name,
    ).toBe("My river run");
    await removeActivity(original.id);
  });
  it("retains automatic and custom names in backups; ignores invalid category keys", async () => {
    const auto = {
      ...samples[2],
      source: "gpx" as const,
      automaticName: "morning" as const,
    };
    const [restored] = await readBackup(backupData([auto]));
    expect(activityName(restored, "zh")).toBe("晨跑");
    const [custom] = await readBackup(
      backupData([withCustomName(auto, "Weekend loop")]),
    );
    expect(activityName(custom, "zh")).toBe("Weekend loop");
    const raw = JSON.parse(backupData([auto]));
    raw.activities[0].automaticName = "__proto__";
    expect(
      (await readBackup(JSON.stringify(raw)))[0].automaticName,
    ).toBeUndefined();
  });
});
