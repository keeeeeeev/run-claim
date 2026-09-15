import { describe, it, expect } from "vitest";
import { cellsToMultiPolygon, latLngToCell, gridDisk } from "h3-js";
import type { MultiPolygon } from "geojson";
import GeoJSONReader from "jsts/org/locationtech/jts/io/GeoJSONReader.js";
import IsValidOp from "jsts/org/locationtech/jts/operation/valid/IsValidOp.js";
import { smoothTerritoryBoundaries } from "../src/territoryDisplayGeometry";
const center = latLngToCell(40, 116, 11);
const shape = (cells: string[]): MultiPolygon => ({
  type: "MultiPolygon",
  coordinates: cellsToMultiPolygon(cells, true),
});
const keys = (g: MultiPolygon) =>
  new Set(g.coordinates.flat(2).map((p) => p.join(",")));
describe("shared smooth display boundaries", () => {
  it("preserves a hole, separate islands and shared inner boundary", () => {
    const inner = gridDisk(center, 2),
      innerSet = new Set(inner);
    const outer = gridDisk(center, 5).filter((c) => !innerSet.has(c));
    const source = [
      shape(outer),
      shape(inner),
      shape([latLngToCell(40.02, 116.02, 11)]),
    ];
    const before = JSON.stringify(source);
    const smooth = smoothTerritoryBoundaries(source);
    const reader = new GeoJSONReader();
    expect(smooth.every((g) => IsValidOp.isValid(reader.read(g)))).toBe(true);
    expect(smooth[0].coordinates[0]).toHaveLength(2);
    const outside = keys(smooth[0]);
    expect([...keys(smooth[1])].every((k) => outside.has(k))).toBe(true);
    expect(smooth[2].coordinates).toHaveLength(1);
    expect(JSON.stringify(smooth)).not.toBe(before);
    expect(JSON.stringify(source)).toBe(before);
  });
  it("produces identical shapes regardless of group order and leaves empty input empty", () => {
    const ring = gridDisk(center, 3).filter((c) => c !== center);
    const groups = [shape(ring), shape([center])];
    const a = smoothTerritoryBoundaries(groups);
    const b = smoothTerritoryBoundaries([...groups].reverse()).reverse();
    const rounded = (g: MultiPolygon[]) =>
      JSON.stringify(g, (_, v) =>
        typeof v === "number" ? Number(v.toFixed(9)) : v,
      );
    expect(rounded(a)).toBe(rounded(b));
    expect(smoothTerritoryBoundaries([])).toEqual([]);
  });
});

it("removes hex-scale corners rather than merely hiding outlines", () => {
  const source = shape(gridDisk(center, 4));
  const result = smoothTerritoryBoundaries([source])[0];
  const maxTurn = (ring: number[][]) => {
    const points = ring.slice(0, -1);
    return Math.max(
      ...points.map((p, i) => {
        const a = points[(i + points.length - 1) % points.length],
          b = points[(i + 1) % points.length];
        const u = [p[0] - a[0], p[1] - a[1]],
          v = [b[0] - p[0], b[1] - p[1]];
        return Math.abs(
          Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]),
        );
      }),
    );
  };
  expect(maxTurn(result.coordinates[0][0])).toBeLessThan(
    maxTurn(source.coordinates[0][0]) * 0.25,
  );
});
