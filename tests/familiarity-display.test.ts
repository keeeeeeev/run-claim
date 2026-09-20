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
