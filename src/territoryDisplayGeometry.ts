import type { MultiPolygon, Position } from "geojson";
import GeoJSONReader from "jsts/org/locationtech/jts/io/GeoJSONReader.js";
import IsValidOp from "jsts/org/locationtech/jts/operation/valid/IsValidOp.js";

// Shared vertices are relaxed together, so adjacent winner/band boundaries coincide.
// This is a small cartographic displacement only; hit testing uses original H3 cells.
export function smoothTerritoryBoundaries(
  geometries: MultiPolygon[],
): MultiPolygon[] {
  type Node = { point: Position; neighbors: Set<string> };
  const nodes = new Map<string, Node>();
  const key = (p: Position) => `${p[0].toFixed(9)},${p[1].toFixed(9)}`;
  const add = (p: Position) => {
    const id = key(p);
    if (!nodes.has(id))
      nodes.set(id, { point: p.slice(), neighbors: new Set() });
    return id;
  };
  const rings = geometries.map((g) =>
    g.coordinates.map((polygon) =>
      polygon.map((ring) => {
        const ids: string[] = [];
        // Subdivide before relaxation to round corners instead of just shrinking hexes.
        for (let i = 0; i < ring.length - 1; i++) {
          const a = ring[i],
            b = ring[i + 1];
          for (let j = 0; j < 4; j++)
            ids.push(
              add([
                a[0] + ((b[0] - a[0]) * j) / 4,
                a[1] + ((b[1] - a[1]) * j) / 4,
              ]),
            );
        }
        ids.forEach((id, i) => {
          const next = ids[(i + 1) % ids.length];
          if (id !== next) {
            nodes.get(id)!.neighbors.add(next);
            nodes.get(next)!.neighbors.add(id);
          }
        });
        return ids;
      }),
    ),
  );
  let positions = new Map([...nodes].map(([id, n]) => [id, n.point]));
  const reader = new GeoJSONReader();
  let valid = geometries;
  // Keep tiny isolated rings at their original scale; their corners are rounded below.
  const tiny = new Set<string>(),
    seen = new Set<string>();
  for (const id of nodes.keys()) {
    if (seen.has(id)) continue;
    const component: string[] = [],
      pending = [id];
    while (pending.length) {
      const next = pending.pop()!;
      if (seen.has(next)) continue;
      seen.add(next);
      component.push(next);
      pending.push(...nodes.get(next)!.neighbors);
    }
    if (component.length <= 48) component.forEach((k) => tiny.add(k));
  }
  // Smooth cell-scale zigzags without pointwise clipping, which creates new corners.
  const relax = (weight: number) => {
    positions = new Map(
      [...nodes].map(([id, n]) => {
        const p = positions.get(id)!;
        if (n.neighbors.size !== 2 || tiny.has(id)) return [id, p];
        const [a, b] = [...n.neighbors].map((k) => positions.get(k)!);
        return [
          id,
          [
            p[0] + weight * ((a[0] + b[0]) / 2 - p[0]),
            p[1] + weight * ((a[1] + b[1]) / 2 - p[1]),
          ],
        ];
      }),
    );
  };
  for (let pass = 0; pass < 128; pass++) {
    relax(0.5);
    if ((pass + 1) % 8 !== 0) continue;
    // Stop the whole shared pass rather than clipping individual points into angles.
    if (
      [...nodes].some(([id, n]) => {
        const p = positions.get(id)!;
        return (
          Math.hypot(
            (p[0] - n.point[0]) *
              111320 *
              Math.cos((n.point[1] * Math.PI) / 180),
            (p[1] - n.point[1]) * 111320,
          ) > 30
        );
      })
    )
      break;
    const candidate: MultiPolygon[] = rings.map((polygons) => ({
      type: "MultiPolygon",
      coordinates: polygons.map((polygon) =>
        polygon.map((ids) => [...ids, ids[0]].map((id) => positions.get(id)!)),
      ),
    }));
    // Keep the last valid shared pass; never repair/destroy holes or islands to smooth them.
    if (!candidate.every((g) => IsValidOp.isValid(reader.read(g)))) break;
    valid = candidate;
  }
  // Round residual straight joins on the shared graph; pin multi-way junctions.
  const junctions = new Set(
    [...nodes]
      .filter(([, n]) => n.neighbors.size !== 2)
      .map(([id]) => key(positions.get(id)!)),
  );
  for (let pass = 0; pass < 3; pass++) {
    const candidate: MultiPolygon[] = valid.map((g) => ({
      type: "MultiPolygon",
      coordinates: g.coordinates.map((polygon) =>
        polygon.map((ring) => {
          const points = ring.slice(0, -1);
          const rounded = points.flatMap((p, i) => {
            if (junctions.has(key(p))) return [p];
            const previous = points[(i + points.length - 1) % points.length],
              next = points[(i + 1) % points.length];
            return [
              [
                p[0] * 0.75 + previous[0] * 0.25,
                p[1] * 0.75 + previous[1] * 0.25,
              ],
              [p[0] * 0.75 + next[0] * 0.25, p[1] * 0.75 + next[1] * 0.25],
            ];
          });
          return [...rounded, rounded[0]];
        }),
      ),
    }));
    if (!candidate.every((g) => IsValidOp.isValid(reader.read(g)))) break;
    valid = candidate;
  }
  return valid;
}
