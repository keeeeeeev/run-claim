import {
  latLngToCell,
  cellToBoundary,
  polygonToCells,
  cellArea,
  UNITS,
} from "h3-js";
import { routeLinework } from "./route-geometry";
import { enclosedFaces } from "./planar-areas";
import area from "@turf/area";
import { polygon } from "@turf/helpers";
import unkinkPolygon from "@turf/unkink-polygon";
import type { Activity, Analysis, ClaimFace, Point, Track } from "./types";
import type { FeatureCollection, Polygon, MultiLineString } from "geojson";

export const GEOMETRY_VERSION = "0.7A.2" as const;
export const RULES = {
  resolution: 11,
  stepM: 15,
  closureM: 30,
  minLoopM: 400,
  minAreaM2: 10000,
  maxAreaM2: 25e6,
  maxDistanceKm: 150,
  maxCells: 18000,
} as const;
export class TrackError extends Error {
  constructor(public code: string) {
    super(code);
  }
}
export function meters(a: Point, b: Point): number {
  const rad = Math.PI / 180;
  const dlat = (b.lat - a.lat) * rad,
    dlon = (b.lon - a.lon) * rad;
  const h =
    Math.sin(dlat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dlon / 2) ** 2;
  return (
    6371008.8 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)))
  );
}
export function validatePoint(p: Point) {
  return (
    Number.isFinite(p.lat) &&
    Number.isFinite(p.lon) &&
    Math.abs(p.lat) <= 85 &&
    Math.abs(p.lon) <= 180
  );
}
export function cleanTracks(input: Track[]): {
  tracks: Track[];
  warnings: string[];
} {
  const tracks: Track[] = [];
  const warnings = new Set<string>();
  for (const raw of input) {
    let current: Track = [];
    const flush = () => {
      if (current.length > 1) tracks.push(current);
      current = [];
    };
    for (const p of raw) {
      if (!validatePoint(p)) {
        warnings.add("invalidPoints");
        flush();
        continue;
      }
      const prev = current.at(-1);
      if (prev) {
        const d = meters(prev, p);
        const seconds =
          prev.time && p.time
            ? (Date.parse(p.time) - Date.parse(prev.time)) / 1000
            : 0;
        if (
          d > 500 ||
          (seconds > 120 && d > 100) ||
          (seconds > 0 && d > 50 && d / seconds > 15)
        ) {
          warnings.add("gaps");
          flush();
        } else if (d < 1) continue;
      }
      current.push(p);
    }
    flush();
  }
  if (!tracks.length) throw new TrackError("noTrack");
  return { tracks, warnings: [...warnings] };
}
function sample(track: Track): Track {
  const result: Track = [track[0]];
  for (let i = 1; i < track.length; i++) {
    const a = track[i - 1],
      b = track[i],
      steps = Math.max(1, Math.ceil(meters(a, b) / RULES.stepM));
    for (let j = 1; j <= steps; j++)
      result.push({
        lat: a.lat + ((b.lat - a.lat) * j) / steps,
        lon: a.lon + ((b.lon - a.lon) * j) / steps,
      });
  }
  return result;
}
export function analyze(tracks: Track[]): Analysis {
  let distanceM = 0,
    loops = 0;
  for (const track of tracks)
    for (let i = 1; i < track.length; i++)
      distanceM += meters(track[i - 1], track[i]);
  if (distanceM / 1000 > RULES.maxDistanceKm) throw new TrackError("tooLong");
  if (distanceM < 30) throw new TrackError("tooShort");
  const visited = new Set<string>(),
    influenced = new Set<string>(),
    warnings = new Set<string>();
  const faces: ClaimFace[] = [];
  // Exact noded faces are authoritative. Near-return recovery contributes only
  // cells not already explained by exact faces; it must not rescore a whole face.
  const addFace = (cells: string[], size: number, supplemental = false) => {
    const owned = [...new Set(cells)]
      .filter((c) => !supplemental || !influenced.has(c))
      .sort();
    if (owned.length) faces.push({ id: "", areaKm2: size / 1e6, cells: owned });
    cells.forEach((c) => influenced.add(c));
  };
  let faceCount = 0;
  try {
    for (const geometry of enclosedFaces(routeLinework(tracks))) {
      const size = area(polygon(geometry.coordinates));
      if (size < RULES.minAreaM2) continue;
      if (size > RULES.maxAreaM2) {
        warnings.add("largeLoop");
        continue;
      }
      const boundary = geometry.coordinates[0].map(([lon, lat]) => ({
        lon,
        lat,
      }));
      const perimeter = boundary.reduce(
        (sum, p, i) => sum + (i ? meters(boundary[i - 1], p) : 0),
        0,
      );
      if (perimeter < RULES.minLoopM) continue;
      const cells = polygonToCells(
        geometry.coordinates,
        RULES.resolution,
        true,
      );
      if (
        influenced.size + cells.filter((c) => !influenced.has(c)).length >
        RULES.maxCells
      ) {
        warnings.add("largeLoop");
        continue;
      }
      addFace(cells, size);
      faceCount++;
    }
  } catch {
    warnings.add("complexLoop");
  }

  for (const raw of tracks) {
    const points = sample(raw),
      lengths = [0];
    const bins = new Map<string, number[]>();
    const origin = points[0],
      cos = Math.cos((origin.lat * Math.PI) / 180);
    const xy = (p: Point) => [
      Math.floor(((p.lon - origin.lon) * 111195 * cos) / RULES.closureM),
      Math.floor(((p.lat - origin.lat) * 111195) / RULES.closureM),
    ];
    let chain: number[] = [];
    const activePoints = new Set<number>();
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      visited.add(latLngToCell(p.lat, p.lon, RULES.resolution));
      if (i) lengths.push(lengths[i - 1] + meters(points[i - 1], p));
      const [x, y] = xy(p);
      let accepted = false;
      for (let dx = -1; dx <= 1 && !accepted; dx++)
        for (let dy = -1; dy <= 1 && !accepted; dy++) {
          const near = bins.get(`${x + dx},${y + dy}`) ?? [];
          for (let n = near.length - 1; n >= 0; n--) {
            const j = near[n];
            if (
              !activePoints.has(j) ||
              lengths[i] - lengths[j] < RULES.minLoopM ||
              meters(points[j], p) > RULES.closureM
            )
              continue;
            const segment = chain
              .slice(chain.indexOf(j))
              .map((index) => points[index]);
            segment.push(p);
            const perimeter = segment.reduce(
              (sum, q, index) =>
                sum + (index ? meters(segment[index - 1], q) : 0),
              0,
            );
            if (perimeter < RULES.minLoopM) continue;
            const ring = segment.map((q) => [q.lon, q.lat]);
            ring.push([...ring[0]]);
            let faces;
            try {
              // Exact retraces occur on shared park connectors. Split repeated
              // vertices before polygonization so a retraced edge adds no area.
              const pieces: number[][][] = [];
              let path: number[][] = [];
              const positions = new Map<string, number>();
              for (const vertex of ring) {
                const key = vertex.map((v) => v.toFixed(10)).join(",");
                const previous = positions.get(key);
                if (previous !== undefined) {
                  const piece = [...path.slice(previous), vertex];
                  if (piece.length >= 4) pieces.push(piece);
                  path
                    .slice(previous + 1)
                    .forEach((v) =>
                      positions.delete(v.map((n) => n.toFixed(10)).join(",")),
                    );
                  path = path.slice(0, previous + 1);
                } else {
                  positions.set(key, path.length);
                  path.push(vertex);
                }
              }
              faces = pieces.flatMap(
                (piece) => unkinkPolygon(polygon([piece])).features,
              );
            } catch {
              warnings.add("complexLoop");
              continue;
            }
            let found = false;
            for (const face of faces) {
              const size = area(face);
              if (size < RULES.minAreaM2) continue;
              if (size > RULES.maxAreaM2) {
                warnings.add("largeLoop");
                continue;
              }
              const cells = polygonToCells(
                face.geometry.coordinates,
                RULES.resolution,
                true,
              );
              if (
                influenced.size +
                  cells.filter((c) => !influenced.has(c)).length >
                RULES.maxCells
              ) {
                warnings.add("largeLoop");
                continue;
              }
              addFace(cells, size, true);
              found = true;
            }
            if (found) {
              loops++;
              const cut = chain.indexOf(j);
              chain.slice(cut).forEach((index) => activePoints.delete(index));
              chain = chain.slice(0, cut);
              accepted = true;
              break;
            }
          }
        }
      chain.push(i);
      activePoints.add(i);
      const key = `${x},${y}`;
      const bucket = bins.get(key) ?? [];
      bucket.push(i);
      bins.set(key, bucket);
    }
  }
  loops = Math.max(loops, faceCount);
  visited.forEach((c) => influenced.delete(c));
  const uniqueFaces = new Map<string, ClaimFace>();
  for (const face of faces) {
    face.cells = face.cells.filter((c) => !visited.has(c));
    if (!face.cells.length) continue;
    const key = face.cells.join(",");
    const previous = uniqueFaces.get(key);
    if (!previous || face.areaKm2 < previous.areaKm2)
      uniqueFaces.set(key, face);
  }
  const claimFaces = [...uniqueFaces.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, face], i) => ({ ...face, id: `face-${i + 1}` }));
  return {
    faces: claimFaces,
    distanceKm: distanceM / 1000,
    visited: [...visited],
    influenced: [...influenced],
    loops,
    warnings: [...warnings],
  };
}
export function union(activities: Activity[]) {
  const visited = new Set(activities.flatMap((a) => a.visited)),
    influenced = new Set(activities.flatMap((a) => a.influenced));
  visited.forEach((c) => influenced.delete(c));
  return { visited: [...visited], influenced: [...influenced] };
}
export function areaKm2(cells: string[]) {
  return cells.reduce((sum, c) => sum + cellArea(c, UNITS.km2), 0);
}
export function cellsGeoJSON(cells: string[]): FeatureCollection<Polygon> {
  return {
    type: "FeatureCollection",
    features: cells.map((id) => {
      const ring = cellToBoundary(id, true);
      ring.push([...ring[0]] as [number, number]);
      return {
        type: "Feature",
        properties: { id },
        geometry: { type: "Polygon", coordinates: [ring] },
      };
    }),
  };
}
export function tracksGeoJSON(
  tracks: Track[],
): FeatureCollection<MultiLineString> {
  return {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: {},
        geometry: {
          type: "MultiLineString",
          coordinates: tracks.map((t) => t.map((p) => [p.lon, p.lat])),
        },
      },
    ],
  };
}
