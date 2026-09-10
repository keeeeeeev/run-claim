import {
  sameActivity,
  fingerprint,
  MAX_FILE_BYTES,
  parseActivityFile,
} from "./importer";
import { TrackError } from "./engine";
import type { Activity } from "./types";
export type ImportEntry = {
  filename: string;
  activity?: Activity;
  error?: string;
};
export function validateBatchSize(files: readonly Pick<File, "size">[]) {
  if (files.reduce((sum, file) => sum + file.size, 0) > MAX_FILE_BYTES)
    throw new TrackError("tooLarge");
}
export async function readActivityBatch(
  files: readonly File[],
  existing: Activity[],
  progress: (completed: number) => void = () => {},
  parse = parseActivityFile,
): Promise<ImportEntry[]> {
  validateBatchSize(files);
  const known = [...existing];
  const entries: ImportEntry[] = [];
  for (const file of files) {
    // Yield between files so progress and the rest of the UI can paint.
    await new Promise((resolve) => setTimeout(resolve, 0));
    try {
      const activity = await parse(file);
      // Undated runs are checked after the user supplies their actual date.
      if (
        !activity.warnings.includes("noDate") &&
        known.some((a) => sameActivity(a, activity))
      )
        entries.push({ filename: file.name, error: "duplicate" });
      else {
        if (!activity.warnings.includes("noDate")) known.push(activity);
        entries.push({ filename: file.name, activity });
      }
    } catch (error) {
      entries.push({
        filename: file.name,
        error: error instanceof TrackError ? error.code : "genericError",
      });
    }
    progress(entries.length);
  }
  return entries;
}
export async function prepareBatch(
  entries: ImportEntry[],
  existing: Activity[],
) {
  const known = [...existing];
  const activities: Activity[] = [];
  for (const entry of entries) {
    if (!entry.activity) continue;
    const a = entry.activity;
    if (
      !a.name.trim() ||
      !/^\d{4}-\d{2}-\d{2}$/.test(a.date) ||
      !Number.isFinite(Date.parse(a.date))
    )
      throw new TrackError("required");
    const identity = a.warnings.includes("noDate")
      ? await fingerprint(a.tracks, a.date)
      : a.fingerprint;
    const ready = { ...a, name: a.name.trim(), fingerprint: identity };
    if (known.some((other) => sameActivity(other, ready))) continue;
    known.push(ready);
    activities.push(ready);
  }
  return activities;
}
