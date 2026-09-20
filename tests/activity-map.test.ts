import { describe, expect, it } from "vitest";
import { gridDisk, latLngToCell } from "h3-js";
import { activityAreaGeoJSON } from "../src/activityMap";
import { analyze, tracksGeoJSON } from "../src/engine";

const point = (x: number, y: number) => ({
  lon: 116 + x * 0.004,
  lat: 40 + y * 0.004,
});
const outer = [
  [0, 0],
  [2, 0],
  [2, 2],
  [0, 2],
  [0, 0],
].map(([x, y]) => point(x, y));
const cases = {
  "simple loop": [outer],
  "real internal route": [outer, [point(0, 1), point(2, 1)]],
  "multiple faces": [[...outer, point(2, 2), point(0, 2), point(2, 0)]],
  "out and back plus loop": [[point(-1, 0), ...outer, point(-1, 0)]],
};
describe("activity display geometry", () => {
  it("dissolves neighboring cell boundaries into one outline", () => {
    const cells = gridDisk(latLngToCell(40, 116, 11), 1);
    const geometry = activityAreaGeoJSON([...cells, cells[0]]);
    expect(geometry.features).toHaveLength(1);
    expect(geometry.features[0].geometry.coordinates).toHaveLength(1);
    expect(geometry.features[0].geometry.coordinates[0]).toHaveLength(1);
    expect(activityAreaGeoJSON([]).features).toEqual([]);
  });
  it("does not fill a GPS loop without accepted enclosure coverage", () => {
    expect(
      activityAreaGeoJSON([], [outer], analyze([outer]).visited).features,
    ).toEqual([]);
  });
  it("retains accepted coverage when exact GPS faces are unavailable", () => {
    const analysis = analyze([outer]);
    expect(
      activityAreaGeoJSON(analysis.influenced, [], analysis.visited),
    ).toEqual(activityAreaGeoJSON(analysis.influenced));
  });
  for (const [name, tracks] of Object.entries(cases)) {
    it(`preserves every GPS section and original analysis: ${name}`, () => {
      const analysis = analyze(tracks);
      const before = JSON.stringify(analysis);
      expect(analysis.influenced.length).toBeGreaterThan(0);
      const area = activityAreaGeoJSON(
        analysis.influenced,
        tracks,
        analysis.visited,
      );
      expect(area.features).toHaveLength(1);
      // All internal faces dissolve into the real outer square, with no route gaps.
      expect(area.features[0].geometry.coordinates).toHaveLength(1);
      expect(area.features[0].geometry.coordinates[0]).toHaveLength(1);
      const outline = area.features[0].geometry.coordinates[0][0];
      for (const [lon, lat] of outline) {
        expect(
          lon === 116 || lon === 116.008 || lat === 40 || lat === 40.008,
        ).toBe(true);
      }
      expect(area.features[0].properties).toEqual({});
      expect(tracksGeoJSON(tracks).features[0].geometry.coordinates).toEqual(
        tracks.map((track) => track.map((p) => [p.lon, p.lat])),
      );
      expect(JSON.stringify(analysis)).toBe(before);
    });
  }
});
