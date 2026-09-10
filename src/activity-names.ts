import type { Activity, Locale, Track } from "./types";
export const runNames = {
  morning: { en: "Morning Run", zh: "晨跑" },
  afternoon: { en: "Afternoon Run", zh: "午后跑" },
  evening: { en: "Evening Run", zh: "夜跑" },
  night: { en: "Night Run", zh: "深夜跑" },
  run: { en: "Run", zh: "跑步" },
} as const;
export type AutomaticName = keyof typeof runNames;
export function isAutomaticName(value: unknown): value is AutomaticName {
  return typeof value === "string" && Object.hasOwn(runNames, value);
}
export function periodForHour(hour: number): AutomaticName {
  if (!Number.isFinite(hour) || hour < 0 || hour >= 24) return "run";
  if (hour < 5 || hour >= 22) return "night";
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  return "evening";
}
export function suggestedName(tracks: Track[]): AutomaticName {
  const first = tracks
    .flat()
    .find((p) => p.time && Number.isFinite(Date.parse(p.time)))?.time;
  return first ? periodForHour(new Date(first).getHours()) : "run";
}
export function activityName(
  a: Pick<Activity, "name" | "nameEn" | "automaticName">,
  locale: Locale,
) {
  if (isAutomaticName(a.automaticName))
    return runNames[a.automaticName][locale];
  return locale === "en" ? (a.nameEn ?? a.name) : a.name;
}
export function withCustomName(a: Activity, value: string): Activity {
  const name = value.trim();
  if (!name || name.length > 100) throw new Error("invalidRunName");
  return { ...a, name, nameEn: undefined, automaticName: undefined };
}
