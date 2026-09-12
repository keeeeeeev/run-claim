import { GEOMETRY_VERSION } from "./engine";
import { inferCity } from "./cities";
import olympic from "./data/olympic-forest.json";
import type { Activity, Point } from "./types";
import { analyze, meters } from "./engine";
function interpolate(coords: number[][]): Point[] {
  const points: Point[] = [];
  for (let i = 1; i < coords.length; i++) {
    const a = { lon: coords[i - 1][0], lat: coords[i - 1][1] },
      b = { lon: coords[i][0], lat: coords[i][1] },
      n = Math.ceil(meters(a, b) / 20);
    for (let j = 0; j < n; j++)
      points.push({
        lon: a.lon + ((b.lon - a.lon) * j) / n,
        lat: a.lat + ((b.lat - a.lat) * j) / n,
      });
  }
  points.push({ lon: coords.at(-1)![0], lat: coords.at(-1)![1] });
  return points;
}
const loop = olympic.south;
const source = [
  {
    id: "sample-forest",
    name: "奥森南北园经典环线",
    nameEn: "Olympic Forest · South + North",
    date: "2026-09-10",
    coords: olympic.full,
  },
  {
    id: "sample-river",
    name: "奥森轻松折返",
    nameEn: "Forest Park · Easy out & back",
    date: "2026-09-08",
    coords: olympic.outback,
  },
  {
    id: "sample-loop",
    name: "奥森南园环线",
    nameEn: "Olympic Forest · South loop",
    date: "2026-09-06",
    coords: loop,
  },
];
export const samples: Activity[] = source.map((s) => {
  const tracks = [interpolate(s.coords)];
  return {
    ...analyze(tracks),
    id: s.id,
    fingerprint: s.id,
    name: s.name,
    nameEn: s.nameEn,
    date: s.date,
    tracks,
    source: "sample",
    activityType: "running",
    createdAt: s.date,
    rulesVersion: GEOMETRY_VERSION,
    city: inferCity(tracks),
  };
});

// Fictional repeat sessions on the same public South Park geometry.
for (const [i, date] of [
  "2026-09-05",
  "2026-09-04",
  "2026-09-03",
  "2026-09-02",
  "2026-09-01",
  "2026-08-31",
  "2026-08-01",
].entries()) {
  samples.push({
    ...samples[2],
    id: `sample-repeat-${i}`,
    fingerprint: `sample-repeat-${i}`,
    date,
    createdAt: date,
  });
}
