import { openDB } from "idb";
import type { Activity, Track } from "./types";
import { analyze, cleanTracks, TrackError } from "./engine";
import { fingerprint } from "./importer";
const database = () =>
  openDB("run-claim", 1, {
    upgrade(db) {
      db.createObjectStore("activities", { keyPath: "id" });
    },
  });
export async function loadActivities(): Promise<Activity[]> {
  return (await database()).getAll("activities");
}
export async function saveActivity(activity: Activity) {
  await (await database()).put("activities", activity);
}
export async function removeActivity(id: string) {
  await (await database()).delete("activities", id);
}
export async function saveBatch(activities: Activity[]) {
  const db = await database(),
    tx = db.transaction("activities", "readwrite");
  for (const a of activities) await tx.store.put(a);
  await tx.done;
}
export function backupData(activities: Activity[]) {
  return JSON.stringify(
    {
      format: "run-claim",
      version: 1,
      exportedAt: new Date().toISOString(),
      activities,
    },
    null,
    2,
  );
}
export async function readBackup(text: string): Promise<Activity[]> {
  if (text.length > 30 * 1024 * 1024) throw new TrackError("tooLarge");
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new TrackError("invalidBackup");
  }
  if (
    data?.format !== "run-claim" ||
    data.version !== 1 ||
    !Array.isArray(data.activities) ||
    data.activities.length > 200
  )
    throw new TrackError("invalidBackup");
  const result: Activity[] = [];
  let totalPoints = 0;
  for (const value of data.activities) {
    if (
      value.source !== "gpx" ||
      !Array.isArray(value.tracks) ||
      !value.tracks.every(
        (t: unknown) =>
          Array.isArray(t) &&
          t.every(
            (p) =>
              p &&
              typeof p.lat === "number" &&
              typeof p.lon === "number" &&
              (p.time === undefined || typeof p.time === "string"),
          ),
      )
    )
      throw new TrackError("invalidBackup");
    totalPoints += value.tracks.reduce(
      (n: number, t: Track) => n + t.length,
      0,
    );
    if (
      totalPoints > 150000 ||
      typeof value.name !== "string" ||
      typeof value.date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(value.date) ||
      !Number.isFinite(Date.parse(value.date))
    )
      throw new TrackError("invalidBackup");
    const { tracks, warnings } = cleanTracks(value.tracks),
      metrics = analyze(tracks);
    const firstTime = tracks
      .flat()
      .find((p) => p.time && Number.isFinite(Date.parse(p.time)))?.time;
    result.push({
      ...metrics,
      id: crypto.randomUUID(),
      fingerprint: await fingerprint(tracks, firstTime ?? value.date),
      name: value.name.slice(0, 100),
      date: value.date,
      source: "gpx",
      activityType: "running",
      tracks,
      createdAt: new Date().toISOString(),
      rulesVersion: "0.1",
      warnings: [
        ...new Set([
          ...warnings,
          ...metrics.warnings,
          ...(!firstTime ? ["noDate"] : []),
        ]),
      ],
    });
  }
  return result;
}
