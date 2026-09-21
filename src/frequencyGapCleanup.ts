import type { Feature, MultiPolygon, Polygon } from "geojson";
import area from "@turf/area";
import { getHexagonAreaAvg, UNITS } from "h3-js";
import GeoJSONReader from "jsts/org/locationtech/jts/io/GeoJSONReader.js";
import GeoJSONWriter from "jsts/org/locationtech/jts/io/GeoJSONWriter.js";
import UnaryUnionOp from "jsts/org/locationtech/jts/operation/union/UnaryUnionOp.js";
import OverlayOp from "jsts/org/locationtech/jts/operation/overlay/OverlayOp.js";

// Display approximation only: less than one resolution-11 cell, in square metres.
// Never changes coverage, counts or click lookup. No open gaps are candidates.
export const DISPLAY_GAP_MAX_M2 = getHexagonAreaAvg(11, UNITS.m2) * 0.75;
export const DISPLAY_GAP_MAX_SPAN_M = 150;
type Shape = Feature<MultiPolygon>;
export function cleanupFrequencyGaps(features: Shape[]): Shape[] {
  if (!features.length) return features;
  const reader = new GeoJSONReader(),
    writer = new GeoJSONWriter();
  try {
    const originals = features.map((f) => reader.read(f.geometry));
    const combined = writer.write(
      UnaryUnionOp.union(
        reader.read({
          type: "GeometryCollection",
          geometries: features.map((f) => f.geometry),
        }),
      ),
    ) as Polygon | MultiPolygon;
    const polygons =
      combined.type === "Polygon"
        ? [combined.coordinates]
        : combined.coordinates;
    const additions = new Map<number, Polygon[]>();
    for (const polygon of polygons)
      for (const ring of polygon.slice(1)) {
        const gap: Polygon = { type: "Polygon", coordinates: [ring] };
        if (area(gap) >= DISPLAY_GAP_MAX_M2) continue;
        const lons = ring.map((p) => p[0]),
          lats = ring.map((p) => p[1]);
        const span = Math.hypot(
          (Math.max(...lons) - Math.min(...lons)) *
            111320 *
            Math.cos((lats[0] * Math.PI) / 180),
          (Math.max(...lats) - Math.min(...lats)) * 111320,
        );
        if (span > DISPLAY_GAP_MAX_SPAN_M) continue;
        const geometry = reader.read(gap);
        const neighbors = originals.flatMap((original, i) =>
          OverlayOp.intersection(original, geometry).isEmpty() ? [] : [i],
        );
        neighbors.sort(
          (a, b) =>
            Number(features[a].properties?.band) -
              Number(features[b].properties?.band) || a - b,
        );
        if (!neighbors.length) continue;
        const owner = neighbors[0];
        additions.set(owner, [...(additions.get(owner) ?? []), gap]);
      }
    return features.map((feature, i) => {
      if (!additions.has(i)) return feature;
      const merged = writer.write(
        UnaryUnionOp.union(
          reader.read({
            type: "GeometryCollection",
            geometries: [feature.geometry, ...additions.get(i)!],
          }),
        ),
      ) as Polygon | MultiPolygon;
      return {
        ...feature,
        geometry:
          merged.type === "Polygon"
            ? { type: "MultiPolygon", coordinates: [merged.coordinates] }
            : merged,
      };
    });
  } catch {
    // A cleanup failure must leave the valid shared display and its real holes intact.
    return features;
  }
}
