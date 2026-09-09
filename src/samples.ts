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
const loop = [
  [116.3891, 40.019],
  [116.3927, 40.018],
  [116.3952, 40.0162],
  [116.3972, 40.0133],
  [116.3975, 40.0104],
  [116.3961, 40.0075],
  [116.3923, 40.0061],
  [116.388, 40.0068],
  [116.3849, 40.0087],
  [116.3838, 40.0116],
  [116.3848, 40.0145],
  [116.3867, 40.0171],
  [116.3891, 40.019],
];
const source = [
  {
    id: "sample-forest",
    name: "奥森晨跑",
    nameEn: "Forest Park morning",
    date: "2026-09-09",
    coords: [
      [116.3891, 40.0235],
      [116.3891, 40.0212],
      ...loop,
      [116.3891, 40.0212],
      [116.3891, 40.0235],
    ],
  },
  {
    id: "sample-river",
    name: "河畔折返",
    nameEn: "Riverside out & back",
    date: "2026-09-07",
    coords: [
      [116.3803, 40.007],
      [116.38, 40.0111],
      [116.3804, 40.015],
      [116.3812, 40.019],
      [116.3804, 40.015],
      [116.38, 40.0111],
      [116.3803, 40.007],
    ],
  },
  {
    id: "sample-loop",
    name: "公园环线",
    nameEn: "Park loop",
    date: "2026-09-05",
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
    rulesVersion: "0.1",
  };
});
