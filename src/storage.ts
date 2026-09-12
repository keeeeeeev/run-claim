import { isUserId } from "./participants";
import { isAutomaticName, withCustomName } from "./activity-names";
import { openDB } from "idb";
import type { Activity, Track } from "./types";
import { analyze, cleanTracks, TrackError, GEOMETRY_VERSION } from "./engine";
import { inferCity } from "./cities";
import { fingerprint, sameActivity } from "./importer";
const database = () =>
  openDB("run-claim", 1, {
    upgrade(db) {
      db.createObjectStore("activities", { keyPath: "id" });
    },
  });
function needsUpgrade(a: Activity) {
  return (
    a.rulesVersion !== GEOMETRY_VERSION || !Array.isArray(a.faces) || !a.city
  );
}
function upgradeActivity(a: Activity): Activity {
  const metrics = analyze(a.tracks);
  return {
    ...a,
    ...metrics,
    distanceKm:
      a.rulesVersion === "0.4" || a.rulesVersion === GEOMETRY_VERSION
        ? a.distanceKm
        : metrics.distanceKm,
    city: a.city ?? inferCity(a.tracks),
    rulesVersion: GEOMETRY_VERSION,
    warnings: [
      ...new Set([
        ...a.warnings.filter((w) => w !== "complexLoop" && w !== "largeLoop"),
        ...metrics.warnings,
        ...(a.tracks.length > 1 ? ["recordingBreaks"] : []),
      ]),
    ],
  };
}
export async function loadActivities(): Promise<Activity[]> {
  const all: Activity[] = await (await database()).getAll("activities");
  const records = all.filter((a) => !a.deletedAt);
  const updated = records.filter(needsUpgrade).map(upgradeActivity);
  if (updated.length) await saveBatch(updated);
  const replacements = new Map(updated.map((a) => [a.id, a]));
  return records.map((a) => replacements.get(a.id) ?? a);
}
export async function saveActivity(activity: Activity) {
  await (await database()).put("activities", activity);
}
export async function renameActivity(
  id: string,
  name: string,
): Promise<Activity> {
  const db = await database(),
    tx = db.transaction("activities", "readwrite");
  const record: Activity | undefined = await tx.store.get(id);
  if (!record || record.deletedAt) throw new Error("recordUnavailable");
  const updated = withCustomName(record, name);
  await tx.store.put(updated);
  await tx.done;
  return updated;
}
export async function removeActivity(id: string) {
  await removeActivities([id]);
}
export async function loadDeletedActivities(): Promise<Activity[]> {
  const all: Activity[] = await (await database()).getAll("activities");
  return all
    .filter((a) => a.deletedAt)
    .sort((a, b) => b.deletedAt!.localeCompare(a.deletedAt!));
}
export async function removeActivities(ids: string[]) {
  const db = await database(),
    tx = db.transaction("activities", "readwrite");
  for (const id of new Set(ids)) {
    const record: Activity | undefined = await tx.store.get(id);
    if (record && !record.deletedAt)
      await tx.store.put({ ...record, deletedAt: new Date().toISOString() });
  }
  await tx.done;
}
export async function restoreActivities(ids: string[]) {
  const db = await database(),
    tx = db.transaction("activities", "readwrite");
  const all: Activity[] = await tx.store.getAll();
  const active = all.filter((a) => !a.deletedAt),
    wanted = new Set(ids);
  let restored = 0;
  for (const record of all.filter((a) => a.deletedAt && wanted.has(a.id))) {
    if (active.some((a) => sameActivity(a, record))) continue;
    const { deletedAt, ...run } = record;
    const recovered = needsUpgrade(run) ? upgradeActivity(run) : run;
    await tx.store.put(recovered);
    active.push(recovered);
    restored++;
  }
  await tx.done;
  return restored;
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
      activities: activities.map(({ faces, ...original }) => original),
    },
    null,
    2,
  );
}
export async function readBackup(text: string): Promise<Activity[]> {
  if (text.length > 50 * 1024 * 1024) throw new TrackError("tooLarge");
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new TrackError("invalidBackup");
  }
  if (
    data?.format !== "run-claim" ||
    data.version !== 1 ||
    !Array.isArray(data.activities)
  )
    throw new TrackError("invalidBackup");
  const result: Activity[] = [];
  let totalPoints = 0;
  for (const value of data.activities) {
    if (
      (value.userId !== undefined && !isUserId(value.userId)) ||
      !["gpx", "fit", "tcx"].includes(value.source) ||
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
      totalPoints > 1000000 ||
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
      userId: value.userId ?? "a",
      fingerprint: await fingerprint(tracks, firstTime ?? value.date),
      name: value.name.slice(0, 100),
      nameEn:
        typeof value.nameEn === "string"
          ? value.nameEn.slice(0, 100)
          : undefined,
      automaticName: isAutomaticName(value.automaticName)
        ? value.automaticName
        : undefined,
      date: value.date,
      source: value.source,
      city:
        value.city &&
        typeof value.city.id === "string" &&
        typeof value.city.name === "string" &&
        typeof value.city.nameEn === "string"
          ? {
              id: value.city.id.slice(0, 100),
              name: value.city.name.slice(0, 80),
              nameEn: value.city.nameEn.slice(0, 80),
            }
          : inferCity(tracks),
      activityType: "running",
      tracks,
      createdAt: new Date().toISOString(),
      rulesVersion: GEOMETRY_VERSION,
      warnings: [
        ...new Set([
          ...warnings,
          ...metrics.warnings,
          ...(tracks.length > 1 ? ["recordingBreaks"] : []),
          ...(!firstTime ? ["noDate"] : []),
        ]),
      ],
    });
  }
  return result;
}
