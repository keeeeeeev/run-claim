import { analyze, GEOMETRY_VERSION } from "./engine";
import { samples } from "./samples";
import { shiftDate } from "./competition";
import type { Activity, Track } from "./types";
import type { UserId } from "./participants";
// Synthetic geometry near Beijing for deterministic rule tests, not route guidance.
export const claimPoint = (x: number, y: number) => ({
  lon: 116.38 + x / 85180,
  lat: 40.01 + y / 111195,
});
export function claimPath(vertices: number[][]): Track {
  const points: Track = [];
  for (let i = 0; i < vertices.length; i++) {
    const [x, y] = vertices[i];
    if (i) {
      const [px, py] = vertices[i - 1],
        steps = Math.ceil(Math.hypot(x - px, y - py) / 60);
      for (let j = 1; j < steps; j++)
        points.push(
          claimPoint(px + ((x - px) * j) / steps, py + ((y - py) * j) / steps),
        );
    }
    points.push(claimPoint(x, y));
  }
  return points;
}
export const claimRectangle = (
  x: number,
  y: number,
  width: number,
  height: number,
) =>
  claimPath([
    [x, y],
    [x + width, y],
    [x + width, y + height],
    [x, y + height],
    [x, y],
  ]);
const geometry = new Map<
  string,
  { tracks: Track[]; analysis: ReturnType<typeof analyze> }
>();
export function scenarioActivity(
  key: string,
  tracks: Track[],
  userId: UserId,
  date: string,
  id = key,
): Activity {
  if (!geometry.has(key))
    geometry.set(key, { tracks, analysis: analyze(tracks) });
  const base = geometry.get(key)!;
  return {
    ...samples[0],
    ...base.analysis,
    tracks: base.tracks,
    id: `claim-${id}`,
    fingerprint: `claim-${id}`,
    name: key,
    nameEn: key,
    date,
    userId,
    source: "sample",
    rulesVersion: GEOMETRY_VERSION,
  };
}
export const claimScenarios = [
  {
    id: "nested-once",
    en: "01 · Large vs small, once each",
    zh: "01 · 大圈与小圈，各跑一次",
  },
  {
    id: "nested-repeat",
    en: "02 · Large ×4 vs small ×20",
    zh: "02 · 大圈 4 次与小圈 20 次",
  },
  {
    id: "laps-sessions",
    en: "03 · 20 laps vs 20 active days",
    zh: "03 · 一次 20 圈与分 20 天跑",
  },
  {
    id: "direct-interior",
    en: "04 · 20 passages vs 10 enclosures",
    zh: "04 · 跑过 20 次与圈入 10 次",
  },
  {
    id: "mixed-loops",
    en: "05 · One run, large + small loops",
    zh: "05 · 一次跑步形成大小两个圈",
  },
  {
    id: "overlap",
    en: "06 · Partially overlapping loops",
    zh: "06 · 两个圈部分重叠",
  },
  { id: "figure-eight", en: "07 · Figure-eight", zh: "07 · 8 字路线" },
  { id: "outback-loop", en: "08 · Out-and-back + loop", zh: "08 · 折返加闭环" },
  { id: "tie", en: "09 · Identical contributions", zh: "09 · 相同贡献并列" },
  {
    id: "expiry",
    en: "10 · A run expires tomorrow",
    zh: "10 · 明天进入第 31 天",
  },
] as const;
export type ClaimScenarioId = (typeof claimScenarios)[number]["id"];
export function buildClaimScenario(
  id: ClaimScenarioId,
  today: string,
): Activity[] {
  const large = claimRectangle(0, 0, 2200, 2200),
    small = claimRectangle(650, 650, 450, 450);
  const make = (
    key: string,
    tracks: Track[],
    user: UserId,
    count: number,
    oldest = 0,
  ) =>
    Array.from({ length: count }, (_, i) =>
      scenarioActivity(
        key,
        tracks,
        user,
        shiftDate(today, -oldest - i),
        `${id}-${user}-${i}`,
      ),
    );
  switch (id) {
    case "nested-once":
      return [
        ...make("large", [large], "a", 1),
        ...make("small", [small], "b", 1),
      ];
    case "nested-repeat":
      return [
        ...make("large", [large], "a", 4),
        ...make("small", [small], "b", 20),
      ];
    case "laps-sessions":
      return [
        ...make(
          "20-laps",
          [[...Array.from({ length: 20 }, () => small).flat()]],
          "a",
          1,
        ),
        ...make("small", [small], "b", 20),
      ];
    case "direct-interior":
      return [
        ...make(
          "interior-line",
          [
            claimPath([
              [500, 875],
              [1500, 875],
              [500, 875],
            ]),
          ],
          "a",
          20,
        ),
        ...make("large", [large], "b", 10),
      ];
    case "mixed-loops":
      return make("mixed", [large, claimRectangle(3000, 0, 450, 450)], "a", 1);
    case "overlap":
      return make(
        "overlap",
        [
          claimRectangle(0, 0, 1600, 1600),
          claimRectangle(800, 800, 1600, 1600),
        ],
        "a",
        1,
      );
    case "figure-eight":
      return make(
        "figure-eight",
        [
          claimPath([
            [0, 0],
            [-600, 500],
            [-600, -500],
            [0, 0],
            [600, 500],
            [600, -500],
            [0, 0],
          ]),
        ],
        "a",
        1,
      );
    case "outback-loop":
      return make(
        "outback-loop",
        [
          [
            ...claimPath([
              [-1000, 0],
              [0, 0],
            ]),
            ...claimRectangle(0, 0, 450, 450).slice(1),
            ...claimPath([
              [0, 0],
              [-1000, 0],
            ]).slice(1),
          ],
        ],
        "a",
        1,
      );
    case "tie":
      return [
        ...make("small", [small], "a", 1),
        ...make("small", [small], "b", 1),
      ];
    case "expiry":
      return [
        ...make("small", [small], "a", 1, 29),
        ...make("small", [small], "b", 1),
      ];
  }
}
