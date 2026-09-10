import GeoJSONReader from "jsts/org/locationtech/jts/io/GeoJSONReader.js";
import GeoJSONWriter from "jsts/org/locationtech/jts/io/GeoJSONWriter.js";
import UnaryUnionOp from "jsts/org/locationtech/jts/operation/union/UnaryUnionOp.js";
import Polygonizer from "jsts/org/locationtech/jts/operation/polygonize/Polygonizer.js";
import type { Polygon } from "geojson";
import type { Track } from "./types";

// Node intersections and dissolve retraced edges before extracting every bounded
// face across the recorded sections of one activity, without joining separate runs.
export function enclosedFaces(tracks: Track[]): Polygon[] {
  const coordinates = tracks.map((track) =>
    track.map((p) => [Number(p.lon.toFixed(8)), Number(p.lat.toFixed(8))]),
  );
  const reader = new GeoJSONReader();
  const noded = UnaryUnionOp.union(
    reader.read({ type: "MultiLineString", coordinates }),
  );
  const polygonizer = new Polygonizer();
  polygonizer.add(noded);
  const polygons = polygonizer.getPolygons().toArray();
  const writer = new GeoJSONWriter();
  return polygons.map((p: unknown) => writer.write(p)) as Polygon[];
}
