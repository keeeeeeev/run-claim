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
  for (let pass = 0; pass < 48; pass++) {
    positions = new Map(
      [...nodes].map(([id, n]) => {
        const p = positions.get(id)!;
        if (n.neighbors.size !== 2) return [id, p]; // Pin shared junctions.
        const [a, b] = [...n.neighbors].map((k) => positions.get(k)!);
        const next = [
          p[0] * 0.5 + (a[0] + b[0]) * 0.25,
          p[1] * 0.5 + (a[1] + b[1]) * 0.25,
        ];
        const dx =
          (next[0] - n.point[0]) *
          111320 *
          Math.cos((n.point[1] * Math.PI) / 180);
        const dy = (next[1] - n.point[1]) * 111320;
        const distance = Math.hypot(dx, dy);
        // Limit displacement to eight metres, including small holes and narrow routes.
        const scale = distance > 8 ? 8 / distance : 1;
        return [
          id,
          [
            n.point[0] + (next[0] - n.point[0]) * scale,
            n.point[1] + (next[1] - n.point[1]) * scale,
          ],
        ];
      }),
    );
    if ((pass + 1) % 4 !== 0) continue;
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
  return valid;
}
