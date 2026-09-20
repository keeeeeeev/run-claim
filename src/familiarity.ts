import type { Activity } from "./types";
import { cellsToMultiPolygon } from "h3-js";
import { smoothTerritoryBoundaries } from "./territoryDisplayGeometry";
import type { FeatureCollection, MultiPolygon } from "geojson";
export type Period = "30d" | "all";
export type PlaceVisits = {
  route: number;
  enclosure: number;
  runs: number;
  lastDate: string;
};
export type Familiarity = ReturnType<typeof familiarity>;
export function localToday(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}
export function periodActivities(
  activities: Activity[],
  period: Period,
  today: string,
) {
  const end = Date.parse(`${today}T00:00:00Z`);
  const start = end - 29 * 86400000;
  const ids = new Set<string>();
  return activities.filter((a) => {
    if (a.deletedAt || ids.has(a.id)) return false;
    ids.add(a.id);
    const date = Date.parse(`${a.date}T00:00:00Z`);
    return (
      Number.isFinite(date) &&
      date <= end &&
      (period === "all" || date >= start)
    );
  });
}
export function familiarity(activities: Activity[]) {
  const cells = new Map<string, PlaceVisits>();
  for (const a of activities) {
    const route = new Set(a.visited),
      enclosure = new Set(a.influenced);
    for (const id of new Set([...route, ...enclosure])) {
      const previous = cells.get(id) ?? {
        route: 0,
        enclosure: 0,
        runs: 0,
        lastDate: "",
      };
      cells.set(id, {
        route: previous.route + Number(route.has(id)),
        enclosure: previous.enclosure + Number(enclosure.has(id)),
        runs: previous.runs + 1,
        lastDate: a.date > previous.lastDate ? a.date : previous.lastDate,
      });
    }
  }
  const visited = [...cells].filter(([, v]) => v.route > 0).map(([id]) => id);
  const influenced = [...cells]
    .filter(([, v]) => v.enclosure > 0 && !v.route)
    .map(([id]) => id);
  const repeated = [...cells].filter(([, v]) => v.runs > 1).map(([id]) => id);
  const peak = [...cells].sort(
    (a, b) =>
      b[1].runs - a[1].runs ||
      b[1].route - a[1].route ||
      a[0].localeCompare(b[0]),
  )[0]?.[0];
  return {
    cells,
    visited,
    influenced,
    repeated,
    peak,
    runCount: activities.length,
  };
}
// Cache only display geometry; exact counts remain in the original cells map.
const displayCache = new WeakMap<
  Familiarity,
  Map<string, FeatureCollection<MultiPolygon>>
>();
export function frequencyGeoJSON(
  ids: string[],
  data: Familiarity,
  kind: "route" | "enclosure",
): FeatureCollection<MultiPolygon> {
  const sorted = [...new Set(ids)].sort();
  const key = kind + ":" + sorted.join(",");
  const cache = displayCache.get(data) ?? new Map();
  if (cache.has(key)) return cache.get(key)!;
  const groups = new Map<number, string[]>();
  for (const id of sorted) {
    const count = data.cells.get(id)?.[kind] ?? 0;
    if (!count) continue;
    const band = frequencyBand(count);
    const group = groups.get(band) ?? [];
    group.push(id);
    groups.set(band, group);
  }
  const entries = [...groups].sort(([a], [b]) => a - b);
  const shapes = smoothTerritoryBoundaries(
    entries.map(([, cells]) => ({
      type: "MultiPolygon",
      coordinates: cellsToMultiPolygon(cells, true),
    })),
  );
  const geo: FeatureCollection<MultiPolygon> = {
    type: "FeatureCollection",
    features: entries.map(([band], i) => ({
      type: "Feature",
      properties: { kind, band },
      geometry: shapes[i],
    })),
  };
  cache.set(key, geo);
  displayCache.set(data, cache);
  return geo;
}
export const frequencyColors = {
  light: ["#b9d3fb", "#80acf1", "#427fe0", "#174eaa"],
  dark: ["#304e78", "#4675ad", "#689cda", "#a7ceff"],
};

export const frequencyBands = [
  { min: 1, label: "1" },
  { min: 2, label: "2–4" },
  { min: 5, label: "5–9" },
  { min: 10, label: "10+" },
] as const;
export function frequencyBand(count: number) {
  return count >= frequencyBands[3].min
    ? 3
    : count >= frequencyBands[2].min
      ? 2
      : count >= frequencyBands[1].min
        ? 1
        : 0;
}
