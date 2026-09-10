import GeoJSONReader from "jsts/org/locationtech/jts/io/GeoJSONReader.js";
import GeoJSONWriter from "jsts/org/locationtech/jts/io/GeoJSONWriter.js";
import UnaryUnionOp from "jsts/org/locationtech/jts/operation/union/UnaryUnionOp.js";
import Polygonizer from "jsts/org/locationtech/jts/operation/polygonize/Polygonizer.js";
import type { Polygon } from "geojson";
import type { Track } from "./types";

// Node intersections and dissolve retraced edges before extracting every bounded
// face. The full continuous segment remains available even after a smaller loop.
export function enclosedFaces(track: Track): Polygon[] {
  const coordinates = track.map((p) => [
    Number(p.lon.toFixed(8)),
    Number(p.lat.toFixed(8)),
  ]);
  const reader = new GeoJSONReader();
  const noded = UnaryUnionOp.union(
    reader.read({ type: "LineString", coordinates }),
  );
  const polygonizer = new Polygonizer();
  polygonizer.add(noded);
  const polygons = polygonizer.getPolygons().toArray();
  const writer = new GeoJSONWriter();
  return polygons.map((p: unknown) => writer.write(p)) as Polygon[];
}
