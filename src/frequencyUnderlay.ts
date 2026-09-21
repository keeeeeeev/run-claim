import { cellsToMultiPolygon } from "h3-js";
import type { FeatureCollection, MultiPolygon } from "geojson";
import type { Familiarity } from "./familiarity";
import { smoothDisplayBoundaries } from "./displayGeometry";
const cache = new WeakMap<
  Familiarity,
  Map<string, FeatureCollection<MultiPolygon>>
>();
// A single dissolved outline per visible coverage combination, never cell features.
// Independent of band boundaries so their display seams reveal the lowest color.
export function frequencyUnderlay(
  data: Familiarity,
  route: boolean,
  enclosure: boolean,
): FeatureCollection<MultiPolygon> {
  const key = `${route}:${enclosure}`;
  const entries = cache.get(data) ?? new Map();
  const previous = entries.get(key);
  if (previous) return previous;
  const ids = [
    ...new Set([
      ...(route ? data.visited : []),
      ...(enclosure ? data.influenced : []),
    ]),
  ].sort();
  const geometry = ids.length
    ? smoothDisplayBoundaries([
        { type: "MultiPolygon", coordinates: cellsToMultiPolygon(ids, true) },
      ])[0]
    : undefined;
  const result: FeatureCollection<MultiPolygon> = {
    type: "FeatureCollection",
    features: geometry ? [{ type: "Feature", properties: {}, geometry }] : [],
  };
  entries.set(key, result);
  cache.set(data, entries);
  return result;
}
