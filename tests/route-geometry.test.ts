import { describe, it, expect } from "vitest";
import { latLngToCell } from "h3-js";
import { analyze } from "../src/engine";
import { routeLinework } from "../src/route-geometry";
const p = (x: number, y: number) => ({
  lon: 116.4 + x / 85000,
  lat: 40 + y / 111195,
});
const center = latLngToCell(40 + 250 / 111195, 116.4 + 400 / 85000, 11);
describe("activity-level route continuity", () => {
  it("repairs a 10 m recording gap without modifying raw GPS, time or distance", () => {
    const tracks = [
      [p(0, 0), p(800, 0), p(800, 500)],
      [p(790, 500), p(0, 500), p(0, 0)],
    ];
    const original = JSON.stringify(tracks),
      result = analyze(tracks);
    expect(result.influenced).toContain(center);
    expect(JSON.stringify(tracks)).toBe(original);
    expect(routeLinework(tracks).length).toBeGreaterThan(tracks.length);
  });
  it("does not bridge a 100 m missing stretch to invent an area", () => {
    const tracks = [
      [p(0, 0), p(800, 0), p(800, 500)],
      [p(700, 500), p(0, 500), p(0, 0)],
    ];
    expect(analyze(tracks).influenced).not.toContain(center);
  });
  it("counts an area when another recorded section supplies the missing boundary", () => {
    const tracks = [
      [p(0, 0), p(800, 0), p(800, 500)],
      [p(700, 500), p(0, 500), p(0, 0)],
      [p(650, 500), p(850, 500)],
    ];
    for (const paths of [
      tracks,
      [...tracks].reverse().map((t) => [...t].reverse()),
    ])
      expect(analyze(paths).influenced).toContain(center);
  });
  it("snaps a near endpoint to the interior of a recorded edge", () => {
    const tracks = [
      [p(0, 0), p(800, 0), p(800, 500), p(0, 500), p(0, 10)],
      [p(-100, 0), p(100, 0)],
    ];
    expect(analyze(tracks).influenced).toContain(center);
  });
});
