import type { Point, Track } from "./types";

export const GAP_TOLERANCE_M = 30;
// Display/area-only repairs. Original tracks, timestamps and distance stay intact.
// Only endpoints can meet other segments of the same activity; no long gap is bridged.
export function routeLinework(tracks: Track[]): Track[] {
  const origin = tracks.find((t) => t.length)?.[0];
  if (!origin) return [];
  const cos = Math.cos((origin.lat * Math.PI) / 180);
  const lonDelta = (a: number, b: number) => ((a - b + 540) % 360) - 180;
  const xy = (p: Point) => [
    lonDelta(p.lon, origin.lon) * 111195 * cos,
    (p.lat - origin.lat) * 111195,
  ];
  const lines = tracks
    .filter((t) => t.length > 1)
    .map((t) => t.map((p) => ({ ...p })));
  if (lines.length < 2) return lines;
  type Edge = { a: Point; b: Point; line: number; index: number };
  const buckets = new Map<string, Edge[]>();
  const grid = 100;
  lines.forEach((line, lineIndex) =>
    line.slice(1).forEach((b, index) => {
      const a = line[index],
        [ax, ay] = xy(a),
        [bx, by] = xy(b);
      const edge = { a, b, line: lineIndex, index };
      for (
        let x = Math.floor(Math.min(ax, bx) / grid);
        x <= Math.floor(Math.max(ax, bx) / grid);
        x++
      )
        for (
          let y = Math.floor(Math.min(ay, by) / grid);
          y <= Math.floor(Math.max(ay, by) / grid);
          y++
        ) {
          const key = `${x},${y}`;
          const bucket = buckets.get(key) ?? [];
          bucket.push(edge);
          buckets.set(key, bucket);
        }
    }),
  );
  const inserts = new Map<string, { fraction: number; point: Point }[]>();
  const connectors: Track[] = [];
  lines.forEach((line, lineIndex) =>
    [line[0], line.at(-1)!].forEach((endpoint) => {
      const [px, py] = xy(endpoint);
      let best = GAP_TOLERANCE_M ** 2;
      let hit: { edge: Edge; fraction: number; point: Point } | undefined;
      const seen = new Set<Edge>();
      for (
        let x = Math.floor(px / grid) - 1;
        x <= Math.floor(px / grid) + 1;
        x++
      )
        for (
          let y = Math.floor(py / grid) - 1;
          y <= Math.floor(py / grid) + 1;
          y++
        )
          for (const edge of buckets.get(`${x},${y}`) ?? []) {
            if (edge.line === lineIndex || seen.has(edge)) continue;
            seen.add(edge);
            const [ax, ay] = xy(edge.a),
              [bx, by] = xy(edge.b),
              dx = bx - ax,
              dy = by - ay;
            const fraction = Math.max(
              0,
              Math.min(
                1,
                ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1),
              ),
            );
            const d =
              (px - ax - fraction * dx) ** 2 + (py - ay - fraction * dy) ** 2;
            if (d <= best) {
              best = d;
              hit = {
                edge,
                fraction,
                point: {
                  lon: edge.a.lon + lonDelta(edge.b.lon, edge.a.lon) * fraction,
                  lat: edge.a.lat + (edge.b.lat - edge.a.lat) * fraction,
                },
              };
            }
          }
      if (!hit) return;
      const key = `${hit.edge.line}:${hit.edge.index}`,
        values = inserts.get(key) ?? [];
      values.push({ fraction: hit.fraction, point: hit.point });
      inserts.set(key, values);
      if (best > 1e-12) connectors.push([endpoint, hit.point]);
    }),
  );
  return [
    ...lines.map((line, lineIndex) =>
      line.flatMap((point, index) => [
        point,
        ...(inserts.get(`${lineIndex}:${index}`) ?? [])
          .sort((a, b) => a.fraction - b.fraction)
          .map((v) => v.point),
      ]),
    ),
    ...connectors,
  ];
}
