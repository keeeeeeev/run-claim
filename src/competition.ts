import { areaKm2, cellsGeoJSON } from "./engine";
import { periodActivities } from "./familiarity";
import { activityUser, participantIds, type UserId } from "./participants";
import type { Activity } from "./types";
export const CONTROL_RULES = {
  direct: 10,
  interiorMax: 3,
  referenceKm2: 1,
  windowDays: 30,
} as const;
export type Contribution = {
  route: number;
  enclosure: number;
  score: number;
  days: Set<string>;
};
export type ControlSpot = {
  winner: UserId | "tie";
  contributions: Partial<Record<UserId, Contribution>>;
};
export type Competition = ReturnType<typeof competition>;
export function enclosureWeight(area: number) {
  return Math.min(
    CONTROL_RULES.interiorMax,
    (CONTROL_RULES.interiorMax * CONTROL_RULES.referenceKm2) /
      Math.max(area, 0.000001),
  );
}
export function competition(records: Activity[], asOf: string) {
  const included = periodActivities(records, "30d", asOf);
  const cells = new Map<string, ControlSpot>();
  const summaries = Object.fromEntries(
    participantIds.map((id) => [
      id,
      { runs: 0, days: new Set<string>(), distanceKm: 0, areaKm2: 0 },
    ]),
  ) as Record<
    UserId,
    { runs: number; days: Set<string>; distanceKm: number; areaKm2: number }
  >;
  for (const activity of included) {
    const user = activityUser(activity),
      summary = summaries[user];
    summary.runs++;
    summary.days.add(activity.date);
    summary.distanceKm += activity.distanceKm;
    const route = new Set(activity.visited),
      interior = new Set(activity.influenced.filter((id) => !route.has(id)));
    const weight = enclosureWeight(areaKm2([...interior]));
    for (const id of new Set([...route, ...interior])) {
      const spot = cells.get(id) ?? { winner: user, contributions: {} };
      const contribution = spot.contributions[user] ?? {
        route: 0,
        enclosure: 0,
        score: 0,
        days: new Set<string>(),
      };
      if (route.has(id)) {
        contribution.route++;
        contribution.score += CONTROL_RULES.direct;
      } else {
        contribution.enclosure++;
        contribution.score += weight;
      }
      contribution.days.add(activity.date);
      spot.contributions[user] = contribution;
      cells.set(id, spot);
    }
  }
  const owned: Record<UserId | "tie", string[]> = {
    a: [],
    b: [],
    c: [],
    tie: [],
  };
  for (const [id, spot] of cells) {
    const ranking = Object.entries(spot.contributions).sort(
      (a, b) => b[1]!.score - a[1]!.score,
    );
    spot.winner =
      ranking.length > 1 &&
      Math.abs(ranking[0][1]!.score - ranking[1][1]!.score) < 1e-9
        ? "tie"
        : (ranking[0][0] as UserId);
    owned[spot.winner].push(id);
  }
  for (const id of participantIds) summaries[id].areaKm2 = areaKm2(owned[id]);
  return {
    cells,
    summaries,
    tiedAreaKm2: areaKm2(owned.tie),
    runCount: included.length,
    asOf,
  };
}
export function controlGeoJSON(data: Competition) {
  const geo = cellsGeoJSON([...data.cells.keys()]);
  for (const f of geo.features)
    f.properties = {
      ...f.properties,
      winner: data.cells.get(f.properties!.id)!.winner,
    };
  return geo;
}
export function shiftDate(date: string, days: number) {
  return new Date(Date.parse(`${date}T12:00:00Z`) + days * 86400000)
    .toISOString()
    .slice(0, 10);
}
