import { latLngToCell } from "h3-js";
import { describe, it, expect } from "vitest";
import { analyze, cleanTracks, union } from "../src/engine";
import { parseGPX } from "../src/importer";
import { readBackup, backupData } from "../src/storage";
import { samples } from "../src/samples";
import { detectLocale, messages } from "../src/i18n";
import type { Activity } from "../src/types";
const loop = samples[2].tracks[0];
const gpx = (
  points: { lat: number; lon: number; time?: string }[],
  date = "2026-09-09T00:00:00Z",
) =>
  `<gpx version="1.1" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>Morning run</name><trkseg>${points.map((p, i) => `<trkpt lat="${p.lat}" lon="${p.lon}">${date ? `<time>${new Date(Date.parse(date) + i * 10000).toISOString()}</time>` : ""}</trkpt>`).join("")}</trkseg></trk></gpx>`;
describe("territory geometry", () => {
  it("fills adjacent loops sharing an already traversed boundary in either direction", () => {
    const points = [
      [0, 0],
      [1, 0],
      [2, 0],
      [2, -1],
      [1, -1],
      [1, 0],
      [0, 0],
      [0, -1],
      [1, -1],
    ].map(([x, y]) => ({ lon: 116 + x * 0.01, lat: 40 + y * 0.005 }));
    for (const track of [points, [...points].reverse()]) {
      const result = analyze([track]);
      expect(result.influenced).toContain(latLngToCell(39.9975, 116.005, 11));
      expect(result.influenced).toContain(latLngToCell(39.9975, 116.015, 11));
    }
  });
  it("uses existing edges across file segments of one activity", () => {
    const a = [
      { lat: 40, lon: 116 },
      { lat: 40, lon: 116.01 },
      { lat: 40.005, lon: 116.01 },
    ];
    const b = [
      { lat: 40.005, lon: 116.01 },
      { lat: 40.005, lon: 116 },
      { lat: 40, lon: 116 },
    ];
    expect(analyze([a, b]).influenced).toContain(
      latLngToCell(40.0025, 116.005, 11),
    );
    const separate = union([
      { ...samples[0], ...analyze([a]) },
      { ...samples[0], ...analyze([b]) },
    ]);
    expect(separate.influenced).toHaveLength(0);
  });
  it("out-and-back earns visits but no loop influence", () => {
    const r = analyze(samples[1].tracks);
    expect(r.visited.length).toBeGreaterThan(20);
    expect(r.influenced).toHaveLength(0);
    expect(r.loops).toBe(0);
  });
  it("detects both park loops through a shared connector", () => {
    expect(samples[0].loops).toBeGreaterThanOrEqual(2);
    expect(samples[0].influenced.length).toBeGreaterThan(20);
  });
  it("loop and footprint sets never overlap", () => {
    const r = analyze([loop]);
    expect(r.influenced.every((c) => !r.visited.includes(c))).toBe(true);
  });
  it("repeated loops do not multiply area", () => {
    const once = analyze([loop]);
    const twice = analyze([[...loop, ...loop.slice(1)]]);
    expect(new Set(twice.visited)).toEqual(new Set(once.visited));
    expect(new Set(twice.influenced)).toEqual(new Set(once.influenced));
    expect(twice.loops).toBe(2);
  });
  it("closes small gaps across GPX segment boundaries within one run", () => {
    const split = Math.floor(loop.length / 2);
    const r = analyze([loop.slice(0, split), loop.slice(split)]);
    expect(r.influenced.length).toBeGreaterThan(20);
  });
  it("splits coordinate jumps rather than drawing false routes", () => {
    const cleaned = cleanTracks([
      [...loop.slice(0, 4), { lat: 44, lon: 118 }, ...loop.slice(7, 12)],
    ]);
    expect(cleaned.warnings).toContain("gaps");
    expect(cleaned.tracks).toHaveLength(2);
  });
  it("rejects empty or unusable tracks", () => {
    expect(() => cleanTracks([[{ lat: NaN, lon: 116 }]])).toThrow("noTrack");
  });
  it("deduplicates the union across identical saved runs", () => {
    const one = union([samples[0]]),
      two = union([samples[0], samples[0]]);
    expect(two).toEqual(one);
  });
  it("unions small and large loops without multiplying overlap", () => {
    const combined = union([samples[0], samples[2]]);
    expect(combined.influenced.length).toBeLessThan(
      samples[0].influenced.length + samples[2].influenced.length,
    );
  });
});
describe("GPX import", () => {
  it("reads namespaced GPX and calculates distance", async () => {
    const a = await parseGPX(gpx(loop), "run.gpx");
    expect(a.automaticName).toBeDefined();
    expect(a.date).toBe("2026-09-09");
    expect(a.loops).toBe(1);
    expect(a.distanceKm).toBeGreaterThan(3);
  });
  it("deduplicates a renamed file", async () => {
    const a = await parseGPX(gpx(loop), "a.gpx"),
      b = await parseGPX(gpx(loop), "renamed.gpx");
    expect(a.fingerprint).toBe(b.fingerprint);
  });
  it("keeps the same route on separate days as distinct runs", async () => {
    const a = await parseGPX(gpx(loop), "a.gpx"),
      b = await parseGPX(gpx(loop, "2026-09-10T00:00:00Z"), "b.gpx");
    expect(a.fingerprint).not.toBe(b.fingerprint);
  });
  it("requires a date when timestamps are absent", async () => {
    const a = await parseGPX(gpx(loop, ""), "a.gpx");
    expect(a.date).toBe("");
    expect(a.warnings).toContain("noDate");
  });
  it("rejects XML entities", async () => {
    await expect(
      parseGPX(
        '<!DOCTYPE gpx [<!ENTITY x SYSTEM "file:///etc/passwd">]><gpx/>',
        "a.gpx",
      ),
    ).rejects.toThrow("invalidGPX");
  });
  it("rejects broken XML and non-GPX files", async () => {
    await expect(parseGPX("<gpx><trk>", "a.gpx")).rejects.toThrow("invalidGPX");
    await expect(parseGPX("<html/>", "a.gpx")).rejects.toThrow("invalidGPX");
  });
  it("does not turn a missing coordinate into zero degrees", async () => {
    await expect(
      parseGPX(
        '<gpx><trk><trkseg><trkpt lat="40"/><trkpt lat="40.01"/></trkseg></trk></gpx>',
        "a.gpx",
      ),
    ).rejects.toThrow("noTrack");
  });
});
describe("backup integrity and localization", () => {
  it("recomputes cells from track geometry on restore", async () => {
    const a = await parseGPX(gpx(loop), "a.gpx");
    const restored = await readBackup(
      backupData([
        { ...a, visited: ["fabricated"], influenced: [] } as Activity,
      ]),
    );
    expect(restored[0].visited).toEqual(a.visited);
    expect(restored[0].influenced).toEqual(a.influenced);
    expect(restored[0].fingerprint).toBe(a.fingerprint);
  });
  it("rejects malformed backups", async () => {
    await expect(readBackup('{"format":"other"}')).rejects.toThrow(
      "invalidBackup",
    );
  });
  it("uses the first supported browser language", () => {
    expect(detectLocale(["en-US", "zh-CN"])).toBe("en");
    expect(detectLocale(["zh-TW", "en"])).toBe("zh");
    expect(detectLocale(["fr", "zh-CN"])).toBe("zh");
    expect(detectLocale(["fr"])).toBe("en");
  });
  it("has matching English and Chinese message keys", () => {
    expect(Object.keys(messages.zh).sort()).toEqual(
      Object.keys(messages.en).sort(),
    );
  });
});
