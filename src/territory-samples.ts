import { analyze, GEOMETRY_VERSION, meters } from "./engine";
import { shiftDate } from "./competition";
import { competitionSamples } from "./competition-samples";
import { samples } from "./samples";
import type { Activity, Point } from "./types";
import type { UserId } from "./participants";

// Fictional schematic loops near these parks, not surveyed paths or navigation.
// Only the Olympic example uses sourced public path geometry.
const places = [
  {
    id: "chaoyang",
    name: "朝阳公园示意环线",
    nameEn: "Chaoyang Park · Illustrative loop",
    coordinates: [
      [116.475, 39.934],
      [116.473, 39.938],
      [116.474, 39.944],
      [116.478, 39.946],
      [116.482, 39.944],
      [116.485, 39.94],
      [116.484, 39.935],
      [116.48, 39.933],
      [116.475, 39.934],
    ],
    sessions: { a: 2, b: 1, c: 4 },
  },
  {
    id: "yuyuantan",
    name: "玉渊潭示意环线",
    nameEn: "Yuyuantan Park · Illustrative loop",
    coordinates: [
      [116.313, 39.914],
      [116.313, 39.918],
      [116.317, 39.92],
      [116.322, 39.919],
      [116.326, 39.92],
      [116.329, 39.917],
      [116.328, 39.914],
      [116.323, 39.913],
      [116.318, 39.914],
      [116.313, 39.914],
    ],
    sessions: { a: 3, b: 2, c: 1 },
  },
];

// Analyze each schematic once; repeated sessions reuse immutable derived geometry.
let templates:
  | {
      place: (typeof places)[number];
      tracks: Point[][];
      analysis: ReturnType<typeof analyze>;
    }[]
  | undefined;
function parkTemplates() {
  return (templates ??= places.map((place) => {
    const track: Point[] = [];
    for (let i = 1; i < place.coordinates.length; i++) {
      const [lon, lat] = place.coordinates[i - 1];
      const [endLon, endLat] = place.coordinates[i];
      const steps = Math.ceil(
        meters({ lon, lat }, { lon: endLon, lat: endLat }) / 20,
      );
      for (let j = 0; j < steps; j++)
        track.push({
          lon: lon + ((endLon - lon) * j) / steps,
          lat: lat + ((endLat - lat) * j) / steps,
        });
    }
    const [lon, lat] = place.coordinates.at(-1)!;
    track.push({ lon, lat });
    return { place, tracks: [track], analysis: analyze([track]) };
  }));
}

/** Small transient ordinary demo: you, Jamie and Robin; 22 runs in three places. */
export function territorySamples(reference: string): Activity[] {
  const olympic = competitionSamples(reference).slice(0, 9);
  const parks = parkTemplates().flatMap(({ place, tracks, analysis }) =>
    (Object.entries(place.sessions) as [UserId, number][]).flatMap(
      ([userId, count]) =>
        Array.from({ length: count }, (_, index) => {
          const id = `territory-demo-${place.id}-${userId}-${index}`;
          const date = shiftDate(reference, -(index * 3 + 1));
          return {
            ...analysis,
            id,
            fingerprint: id,
            userId,
            date,
            name: place.name,
            nameEn: place.nameEn,
            tracks,
            source: "sample" as const,
            activityType: "running" as const,
            city: samples[0].city,
            createdAt: date,
            rulesVersion: GEOMETRY_VERSION,
          };
        }),
    ),
  );
  return [...olympic, ...parks];
}
