import { expect, it } from "vitest";
import { gridDisk, gridDistance, latLngToCell } from "h3-js";
import { frequencyGeoJSON, type Familiarity } from "../src/familiarity";
const center = latLngToCell(40, 116, 11);
function data(ids: string[], count: (id: string) => number): Familiarity {
  return {
    cells: new Map(
      ids.map((id) => [
        id,
        {
          route: count(id),
          enclosure: count(id),
          runs: count(id),
          lastDate: "2026-09-20",
        },
      ]),
    ),
    visited: ids,
    influenced: ids,
    repeated: [],
    peak: center,
    runCount: 10,
  };
}
it("dissolves each band, preserves exact counts and keeps route/enclosure independent", () => {
  const ids = gridDisk(center, 5);
  const model = data(
    ids,
    (id) => [10, 5, 2, 1][Math.min(3, gridDistance(center, id))],
  );
  const before = JSON.stringify([...model.cells]);
  const result = frequencyGeoJSON(ids, model, "route");
  expect(result.features.map((f) => f.properties?.band)).toEqual([0, 1, 2, 3]);
  expect(
    result.features.every((f) => f.geometry.coordinates.length === 1),
  ).toBe(true);
  expect(
    result.features
      .slice(0, 3)
      .every((f) => f.geometry.coordinates[0].length === 2),
  ).toBe(true);
  expect(
    frequencyGeoJSON(ids, model, "enclosure").features.map((f) => f.geometry),
  ).toEqual(result.features.map((f) => f.geometry));
  expect(JSON.stringify([...model.cells])).toBe(before);
  expect(
    result.features.every(
      (f) => !("id" in f.properties!) && !("count" in f.properties!),
    ),
  ).toBe(true);
});
it("retains a real hole and distant islands", () => {
  const ids = [
    ...gridDisk(center, 4).filter((id) => gridDistance(center, id) > 1),
    ...gridDisk(latLngToCell(40.02, 116.02, 11), 2),
  ];
  const result = frequencyGeoJSON(
    ids,
    data(ids, () => 1),
    "enclosure",
  );
  expect(result.features).toHaveLength(1);
  expect(result.features[0].geometry.coordinates).toHaveLength(2);
  expect(
    result.features[0].geometry.coordinates.map((p) => p.length).sort(),
  ).toEqual([1, 2]);
});

// Union must have no invented internal holes, and partition areas must not overlap.
import { frequencyDisplayLayers } from "../src/familiarity";
import GeoJSONReader from "jsts/org/locationtech/jts/io/GeoJSONReader.js";
import GeoJSONWriter from "jsts/org/locationtech/jts/io/GeoJSONWriter.js";
import UnaryUnionOp from "jsts/org/locationtech/jts/operation/union/UnaryUnionOp.js";
import area from "@turf/area";
import type { MultiPolygon, Polygon } from "geojson";
function verifySolid(shapes: MultiPolygon[], partition: boolean) {
  const merged = new GeoJSONWriter().write(
    UnaryUnionOp.union(
      new GeoJSONReader().read({
        type: "GeometryCollection",
        geometries: shapes,
      }),
    ),
  ) as Polygon | MultiPolygon;
  const polygons =
    merged.type === "Polygon" ? [merged.coordinates] : merged.coordinates;
  expect(polygons).toHaveLength(1);
  expect(polygons[0]).toHaveLength(1);
  if (partition)
    expect(shapes.reduce((n, g) => n + area(g), 0)).toBeCloseTo(
      area(merged),
      4,
    );
}
for (const bands of [2, 4])
  it(`keeps ${bands} adjoining bands watertight`, () => {
    const ids = gridDisk(center, 6);
    const model = data(
      ids,
      (id) => [1, 2, 5, 10][Math.min(bands - 1, gridDistance(center, id))],
    );
    const layers = frequencyDisplayLayers(ids, [], model);
    verifySolid(
      layers.route.features.map((f) => f.geometry),
      true,
    );
  });
it("shares the route/enclosure boundary exactly and leaves data untouched", () => {
  const ids = gridDisk(center, 6),
    inner = gridDisk(center, 3);
  const outer = ids.filter((id) => !inner.includes(id));
  const model = data(ids, () => 5);
  const before = JSON.stringify([...model.cells]);
  const layers = frequencyDisplayLayers(outer, inner, model);
  verifySolid(
    [...layers.route.features, ...layers.enclosure.features].map(
      (f) => f.geometry,
    ),
    true,
  );
  const hole = layers.route.features[0].geometry.coordinates[0][1];
  const inside = layers.enclosure.features[0].geometry.coordinates[0][0];
  const vertices = (ring: number[][]) =>
    new Set(ring.map((p) => p.map((n) => n.toFixed(12)).join(",")));
  expect(vertices(hole)).toEqual(vertices(inside));
  expect(JSON.stringify([...model.cells])).toBe(before);
});
it("keeps partially overlapping semantic layers free of transparent cracks", () => {
  const ids = gridDisk(center, 6);
  const model = data(ids, () => 2);
  const route = ids.filter((id) => gridDistance(center, id) <= 4);
  const enclosure = ids.filter((id) => gridDistance(center, id) >= 2);
  const layers = frequencyDisplayLayers(route, enclosure, model);
  verifySolid(
    [...layers.route.features, ...layers.enclosure.features].map(
      (f) => f.geometry,
    ),
    false,
  );
  expect(layers.route.features.length).toBeGreaterThan(0);
  expect(layers.enclosure.features.length).toBeGreaterThan(0);
});
it("display cleanup never invents exact counts for a missing cell", () => {
  const ids = gridDisk(center, 3).filter((id) => id !== center);
  const model = data(ids, () => 1);
  const before = JSON.stringify([...model.cells]);
  frequencyDisplayLayers(ids, [], model);
  expect(model.cells.get(center)).toBeUndefined();
  expect(JSON.stringify([...model.cells])).toBe(before);
});
