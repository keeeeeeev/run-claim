import type { Competition } from "./competition";
import type { UserId } from "./participants";
import type { TerritoryFilter } from "./territory";
import { cellsToMultiPolygon } from "h3-js";
import type { FeatureCollection, MultiPolygon } from "geojson";
import { smoothTerritoryBoundaries } from "./territoryDisplayGeometry";

const cache = new WeakMap<Competition, FeatureCollection<MultiPolygon>>();
function aggregateDisplay(data: Competition) {
  const cached = cache.get(data);
  if (cached) return cached;
  const groups = new Map<string, { winner: string; cells: string[] }>();
  for (const [id, spot] of data.cells) {
    const key = spot.winner;
    if (!groups.has(key)) groups.set(key, { winner: spot.winner, cells: [] });
    groups.get(key)!.cells.push(id);
  }
  const entries = [...groups.values()].sort((a, b) =>
    a.winner.localeCompare(b.winner),
  );
  const shapes = smoothTerritoryBoundaries(
    entries.map((g) => ({
      type: "MultiPolygon",
      coordinates: cellsToMultiPolygon(g.cells.sort(), true),
    })),
  );
  const geo: FeatureCollection<MultiPolygon> = {
    type: "FeatureCollection",
    features: entries.map((g, i) => ({
      type: "Feature",
      properties: {
        winner: g.winner,
        opacity: 0.68,
      },
      geometry: shapes[i],
    })),
  };
  cache.set(data, geo);
  return geo;
}
export function territoryGeoJSON(
  data: Competition,
  user: UserId,
  filter: TerritoryFilter,
) {
  // Identity and filter affect upstream cell selection, never strength shading.
  void user;
  void filter;
  return aggregateDisplay(data);
}
