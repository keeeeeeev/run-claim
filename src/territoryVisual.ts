import type { Competition } from "./competition";
import type { UserId } from "./participants";
import type { TerritoryFilter } from "./territory";
import { cellsToMultiPolygon } from "h3-js";
import type { FeatureCollection, MultiPolygon } from "geojson";
import { smoothTerritoryBoundaries } from "./territoryDisplayGeometry";

export function territoryStrengthBand(score: number, direct: number) {
  const ratio = score / direct;
  return ratio < 1 ? 0 : ratio < 3 ? 1 : 2;
}
export function territoryOpacity(score: number, direct: number) {
  return [0.28, 0.5, 0.76][territoryStrengthBand(score, direct)];
}
const cache = new WeakMap<Competition, FeatureCollection<MultiPolygon>>();
function aggregateDisplay(data: Competition) {
  const cached = cache.get(data);
  if (cached) return cached;
  const groups = new Map<
    string,
    { winner: string; band: number; cells: string[] }
  >();
  for (const [id, spot] of data.cells) {
    const band = territoryStrengthBand(spot.totalScore, data.parameters.direct);
    const key = `${spot.winner}:${band}`;
    if (!groups.has(key))
      groups.set(key, { winner: spot.winner, band, cells: [] });
    groups.get(key)!.cells.push(id);
  }
  const entries = [...groups.values()].sort(
    (a, b) => a.winner.localeCompare(b.winner) || a.band - b.band,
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
        band: g.band,
        opacity: [0.28, 0.5, 0.76][g.band],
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
  const geo = aggregateDisplay(data);
  return {
    ...geo,
    features: geo.features.map((f) => ({
      ...f,
      properties: {
        ...f.properties,
        opacity:
          f.properties!.opacity *
          (filter === "mine" && f.properties!.winner !== user ? 0.55 : 1),
      },
    })),
  };
}
