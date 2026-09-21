import { expect, it } from "vitest";
import { gridDisk, gridDistance, latLngToCell } from "h3-js";
import type { Familiarity } from "../src/familiarity";
import { frequencyUnderlay } from "../src/frequencyUnderlay";
const center = latLngToCell(40, 116, 11);
const visited = gridDisk(center, 4).filter((c) => gridDistance(center, c) > 2);
const influenced = gridDisk(center, 2);
const model: Familiarity = {
  visited,
  influenced,
  cells: new Map(
    [...visited, ...influenced].map((c) => [
      c,
      {
        route: Number(visited.includes(c)),
        enclosure: Number(influenced.includes(c)),
        runs: 1,
        lastDate: "2026-09-21",
      },
    ]),
  ),
  repeated: [],
  peak: center,
  runCount: 1,
};
it("follows all four visibility combinations and caches each union", () => {
  const before = JSON.stringify([...model.cells]);
  expect(frequencyUnderlay(model, false, false).features).toEqual([]);
  const route = frequencyUnderlay(model, true, false);
  expect(route.features[0].geometry.coordinates[0]).toHaveLength(2);
  const enclosure = frequencyUnderlay(model, false, true);
  expect(enclosure.features[0].geometry.coordinates[0]).toHaveLength(1);
  const both = frequencyUnderlay(model, true, true);
  expect(both.features).toHaveLength(1);
  expect(both.features[0].geometry.coordinates[0]).toHaveLength(1);
  expect(frequencyUnderlay(model, true, true)).toBe(both);
  expect(frequencyUnderlay(model, true, false)).toBe(route);
  expect(JSON.stringify([...model.cells])).toBe(before);
});
it("preserves real holes and disconnected islands without adding exact counts", () => {
  const second = gridDisk(latLngToCell(40.03, 116.03, 11), 2);
  const data = { ...model, visited: [...visited, ...second], influenced: [] };
  const geo = frequencyUnderlay(data, true, true);
  expect(geo.features[0].geometry.coordinates).toHaveLength(2);
  expect(
    geo.features[0].geometry.coordinates.map((p) => p.length).sort(),
  ).toEqual([1, 2]);
  expect(data.cells).toBe(model.cells);
  expect(data.cells.get(second[0])).toBeUndefined();
});
