import { cellsToMultiPolygon, polygonToCells } from "h3-js";
import type { FeatureCollection, MultiPolygon, Polygon } from "geojson";
import GeoJSONReader from "jsts/org/locationtech/jts/io/GeoJSONReader.js";
import GeoJSONWriter from "jsts/org/locationtech/jts/io/GeoJSONWriter.js";
import UnaryUnionOp from "jsts/org/locationtech/jts/operation/union/UnaryUnionOp.js";
import area from "@turf/area";
import { polygon } from "@turf/helpers";
import { enclosedFaces } from "./planar-areas";
import { routeLinework } from "./route-geometry";
import { RULES, meters } from "./engine";
import type { Track } from "./types";

// Display only: fill accepted GPS faces all the way to their route boundary.
// Route-footprint cells are excluded from scoring interiors, not from this fill.
export function activityAreaGeoJSON(
  cells: string[],
  tracks: Track[] = [],
  visited: string[] = [],
): FeatureCollection<MultiPolygon> {
  const remaining = new Set(cells);
  const coverage = new Set([...cells, ...visited]);
  const shapes: (Polygon | MultiPolygon)[] = [];
  try {
    for (const face of enclosedFaces(routeLinework(tracks))) {
      const size = area(polygon(face.coordinates));
      const ring = face.coordinates[0].map(([lon, lat]) => ({ lon, lat }));
      const perimeter = ring.reduce(
        (sum, p, i) => sum + (i ? meters(ring[i - 1], p) : 0),
        0,
      );
      if (
        size < RULES.minAreaM2 ||
        size > RULES.maxAreaM2 ||
        perimeter < RULES.minLoopM
      )
        continue;
      const interior = polygonToCells(face.coordinates, RULES.resolution, true);
      // Only render faces already represented by the accepted activity coverage.
      if (
        !interior.some((c) => remaining.has(c)) ||
        !interior.every((c) => coverage.has(c))
      )
        continue;
      shapes.push(face);
      interior.forEach((c) => remaining.delete(c));
    }
  } catch {
    // Retain accepted near-return/legacy coverage if exact linework cannot be read.
  }
  if (remaining.size)
    shapes.push({
      type: "MultiPolygon",
      coordinates: cellsToMultiPolygon([...remaining], true),
    });
  if (!shapes.length) return { type: "FeatureCollection", features: [] };
  const reader = new GeoJSONReader();
  const writer = new GeoJSONWriter();
  const merged = writer.write(
    UnaryUnionOp.union(
      reader.read({ type: "GeometryCollection", geometries: shapes }),
    ),
  ) as Polygon | MultiPolygon;
  return {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: {},
        geometry:
          merged.type === "Polygon"
            ? { type: "MultiPolygon", coordinates: [merged.coordinates] }
            : merged,
      },
    ],
  };
}
