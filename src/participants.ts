import type { Activity, Locale } from "./types";
export const participantIds = ["a", "b", "c"] as const;
export type UserId = (typeof participantIds)[number];
export const participantColors = {
  a: "#3477eb",
  b: "#df6a35",
  c: "#9e68d1",
  tie: "#81909f",
};
export function isUserId(value: unknown): value is UserId {
  return participantIds.includes(value as UserId);
}
export function activityUser(a: Pick<Activity, "userId">): UserId {
  return isUserId(a.userId) ? a.userId : "a";
}
export function participantName(id: UserId, locale: Locale) {
  return `${locale === "zh" ? "测试用户" : "Test user"} ${id.toUpperCase()}`;
}
