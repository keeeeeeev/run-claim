import { cellsToMultiPolygon } from "h3-js";
import type { FeatureCollection, MultiPolygon } from "geojson";

// Display geometry only: dissolve cell edges without changing coverage or Claim faces.
export function activityAreaGeoJSON(
  cells: string[],
): FeatureCollection<MultiPolygon> {
  return {
    type: "FeatureCollection",
    features: cells.length
      ? [
          {
            type: "Feature",
            properties: {},
            geometry: {
              type: "MultiPolygon",
              coordinates: cellsToMultiPolygon([...new Set(cells)], true),
            },
          },
        ]
      : [],
  };
}
