import { expect, it } from "vitest";
import type { Feature, MultiPolygon } from "geojson";
import {
  cleanupFrequencyGaps,
  DISPLAY_GAP_MAX_M2,
} from "../src/frequencyGapCleanup";
import area from "@turf/area";
const rect = (x: number, y: number, w: number, h: number) =>
  [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
    [x, y],
  ].map(([a, b]) => [116 + a / 85000, 40 + b / 111320]);
const shape = (rings: number[][][], band = 0): Feature<MultiPolygon> => ({
  type: "Feature",
  properties: { band, kind: "route" },
  geometry: { type: "MultiPolygon", coordinates: [rings] },
});
for (const [name, w, h] of [
  ["tiny hole", 15, 15],
  ["narrow sliver", 2, 100],
] as const)
  it(`cleans ${name}`, () => {
    const original = shape([rect(0, 0, 300, 300), rect(40, 40, w, h)]),
      before = JSON.stringify(original);
    expect(
      area({
        type: "Polygon",
        coordinates: [original.geometry.coordinates[0][1]],
      }),
    ).toBeLessThan(DISPLAY_GAP_MAX_M2);
    expect(
      cleanupFrequencyGaps([original])[0].geometry.coordinates[0],
    ).toHaveLength(1);
    expect(JSON.stringify(original)).toBe(before);
  });
it("retains large holes and exterior-connected gaps", () => {
  const large = shape([rect(0, 0, 300, 300), rect(40, 40, 100, 100)]);
  expect(cleanupFrequencyGaps([large])).toEqual([large]);
  const left = shape([rect(0, 0, 100, 100)]),
    right = shape([rect(102, 0, 100, 100)]);
  expect(cleanupFrequencyGaps([left, right])).toEqual([left, right]);
});
it("assigns a cross-band hole to the lower neighboring band", () => {
  const left = shape(
    [
      [
        [0, 0],
        [50, 0],
        [50, 40],
        [45, 40],
        [45, 60],
        [50, 60],
        [50, 100],
        [0, 100],
        [0, 0],
      ].map(([x, y]) => [116 + x / 85000, 40 + y / 111320]),
    ],
    1,
  );
  const right = shape(
    [
      [
        [50, 0],
        [100, 0],
        [100, 100],
        [50, 100],
        [50, 60],
        [55, 60],
        [55, 40],
        [50, 40],
        [50, 0],
      ].map(([x, y]) => [116 + x / 85000, 40 + y / 111320]),
    ],
    2,
  );
  const cleaned = cleanupFrequencyGaps([left, right]);
  expect(area(cleaned[0])).toBeGreaterThan(area(left));
  expect(cleaned[1]).toEqual(right);
});
