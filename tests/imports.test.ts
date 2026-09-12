import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { Encoder, Profile } from "@garmin/fitsdk";
import {
  sameActivity,
  parseGPX,
  parseTCX,
  parseFIT,
  MAX_FILE_BYTES,
} from "../src/importer";
import {
  readActivityBatch,
  prepareBatch,
  validateBatchSize,
} from "../src/batch-import";
import { readBackup, backupData } from "../src/storage";
import { TrackError } from "../src/engine";
const file = (ext: string) => readFileSync(`public/samples/forest-loop.${ext}`);
const bytes = (b: Uint8Array) => new Uint8Array(b).buffer;
const smallTrack = [
  { lat: 40, lon: 116, time: "2026-09-10T00:00:00.000Z" },
  { lat: 40.001, lon: 116, time: "2026-09-10T00:01:00.000Z" },
];
const smallGPX = `<gpx><trk><trkseg>${smallTrack.map((p) => `<trkpt lat="${p.lat}" lon="${p.lon}"><time>${p.time}</time></trkpt>`).join("")}</trkseg></trk></gpx>`;
describe("watch formats", () => {
  it("reads public GPX, TCX and binary FIT with matching distance and both loops", async () => {
    const activities = await Promise.all([
      parseGPX(file("gpx").toString(), "run.gpx"),
      parseTCX(file("tcx").toString(), "run.tcx"),
      parseFIT(bytes(file("fit")), "run.fit"),
    ]);
    for (const activity of activities) {
      expect(activity.distanceKm).toBeCloseTo(10.77, 1);
      expect(activity.automaticName).toBeDefined();
      expect(activity.automaticName).toBe(activities[0].automaticName);
      expect(activity.loops).toBeGreaterThanOrEqual(2);
      expect(activity.faces!.length).toBeGreaterThanOrEqual(2);
      expect(
        [...new Set(activity.faces!.flatMap((f) => f.cells))].sort(),
      ).toEqual([...activity.influenced].sort());
      expect(activity.warnings).not.toContain("complexLoop");
    }
    expect(activities[1].fingerprint).toBe(activities[0].fingerprint);
    expect(sameActivity(activities[2], activities[0])).toBe(true);
    for (const a of activities) {
      const [restored] = await readBackup(backupData([a]));
      expect(restored.source).toBe(a.source);
      expect(restored.automaticName).toBe(a.automaticName);
      expect(restored.fingerprint).toBe(a.fingerprint);
      expect(restored.influenced).toEqual(a.influenced);
    }
  });
  it("rejects a FIT file with a broken checksum", async () => {
    const corrupted = file("fit");
    corrupted[40] ^= 1;
    await expect(parseFIT(bytes(corrupted), "bad.fit")).rejects.toThrow(
      "invalidFIT",
    );
  });
  it("honors FIT timer stops and semicircle coordinates", async () => {
    const e = new Encoder();
    e.onMesg(Profile.MesgNum.FILE_ID, { type: "activity" });
    const record = (lat: number, time: number) =>
      e.onMesg(Profile.MesgNum.RECORD, {
        positionLat: Math.round((lat * 2147483648) / 180),
        positionLong: Math.round((116 * 2147483648) / 180),
        timestamp: new Date(Date.parse("2026-09-10T00:00:00Z") + time * 1000),
      });
    record(40, 0);
    record(40.001, 60);
    e.onMesg(Profile.MesgNum.EVENT, { event: "timer", eventType: "stopAll" });
    record(40.001, 70);
    record(40, 130);
    e.onMesg(Profile.MesgNum.SESSION, { sport: "running" });
    const a = await parseFIT(bytes(e.close()), "paused.fit");
    expect(a.tracks).toHaveLength(2);
    expect(a.tracks[0][0].lat).toBeCloseTo(40, 5);
    expect(a.influenced).toHaveLength(0);
  });
  it("merges continuous TCX laps but preserves track and GPS breaks", async () => {
    const p = (lat: number, t: number) =>
      `<Trackpoint><Time>2026-09-10T00:0${t}:00Z</Time><Position><LatitudeDegrees>${lat}</LatitudeDegrees><LongitudeDegrees>116</LongitudeDegrees></Position></Trackpoint>`;
    const xml = `<TrainingCenterDatabase><Activities><Activity Sport="Running"><Lap><Track>${p(40, 0)}${p(40.001, 1)}</Track></Lap><Lap><Track>${p(40.002, 2)}${p(40.003, 3)}</Track><Track>${p(40.004, 4)}${p(40.005, 5)}</Track></Lap></Activity></Activities></TrainingCenterDatabase>`;
    const a = await parseTCX(xml, "laps.tcx");
    expect(a.tracks).toHaveLength(3); // 111 m between laps must not be invented as a connection.
    const joined = await parseTCX(xml.replace("40.002", "40.0015"), "laps.tcx");
    expect(joined.tracks).toHaveLength(2);
    await expect(
      parseTCX(xml.replace("Running", "Biking"), "bike.tcx"),
    ).rejects.toThrow("notRunning");
    await expect(
      parseTCX(
        "<TrainingCenterDatabase><Activity/><Activity/></TrainingCenterDatabase>",
        "multi.tcx",
      ),
    ).rejects.toThrow("multipleActivities");
    await expect(parseTCX("<broken>", "bad.tcx")).rejects.toThrow("invalidTCX");
  });
});
describe("batch import", () => {
  it("accepts exactly 50 MiB in aggregate and rejects one extra byte", () => {
    expect(() =>
      validateBatchSize([
        { size: MAX_FILE_BYTES / 2 },
        { size: MAX_FILE_BYTES / 2 },
      ]),
    ).not.toThrow();
    expect(() =>
      validateBatchSize([{ size: MAX_FILE_BYTES }, { size: 1 }]),
    ).toThrow("tooLarge");
  });
  it("has no file count cap, skips duplicate files and isolates failures", async () => {
    const run = await parseGPX(smallGPX, "one.gpx");
    const files = Array.from(
      { length: 251 },
      (_, i) => new File([], `${i}.gpx`),
    );
    let progress = 0;
    const entries = await readActivityBatch(
      files,
      [],
      (n) => {
        progress = n;
      },
      async (f) => {
        if (f.name === "1.gpx") throw new TrackError("invalidGPX");
        return run;
      },
    );
    expect(entries).toHaveLength(251);
    expect(progress).toBe(251);
    expect(entries.filter((e) => e.activity)).toHaveLength(1);
    expect(entries[1].error).toBe("invalidGPX");
    expect(entries[2].error).toBe("duplicate");
    expect(await prepareBatch(entries, [])).toHaveLength(1);
    expect(await prepareBatch(entries, [run])).toHaveLength(0);
  });
  it("rejects an oversized batch before reading any file", async () => {
    let called = false;
    await expect(
      readActivityBatch(
        [{ name: "large.fit", size: MAX_FILE_BYTES + 1 } as File],
        [],
        () => {},
        async () => {
          called = true;
          throw Error();
        },
      ),
    ).rejects.toThrow("tooLarge");
    expect(called).toBe(false);
  });
  it("requires dates, deduplicates undated files after review and preserves separate days", async () => {
    const run = await parseGPX(
      smallGPX.replace(/<time>.*?<\/time>/g, ""),
      "undated.gpx",
    );
    await expect(
      prepareBatch([{ filename: "a", activity: run }], []),
    ).rejects.toThrow("required");
    const entries = ["2026-09-09", "2026-09-09", "2026-09-10"].map((date) => ({
      filename: date,
      activity: { ...run, id: crypto.randomUUID(), date },
    }));
    expect(await prepareBatch(entries, [])).toHaveLength(2);
  });
});
