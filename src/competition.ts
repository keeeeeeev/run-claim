import { areaKm2, cellsGeoJSON, analyze, GEOMETRY_VERSION } from "./engine";
import { periodActivities } from "./familiarity";
import { activityUser, participantIds, type UserId } from "./participants";
import type { Activity } from "./types";
export type ClaimParameters = {
  direct: number;
  interiorMax: number;
  referenceKm2: number;
  windowDays: 30;
};
export const CONTROL_RULES: Readonly<ClaimParameters> = Object.freeze({
  direct: 10,
  interiorMax: 3,
  referenceKm2: 1,
  windowDays: 30,
});
export type Contribution = {
  route: number;
  enclosure: number;
  score: number;
  /** Exact fraction of all effective contributions at this location (0–1). */
  share: number;
  /** Whole percentages apportioned to total 100; never used for ranking. */
  sharePercent: number;
  days: Set<string>;
};
export type ControlSpot = {
  totalScore: number;
  participantCount: number;
  leaders: UserId[];
  winner: UserId | "tie";
  contributions: Partial<Record<UserId, Contribution>>;
};
export type Competition = ReturnType<typeof competition>;
export function validateClaimParameters(
  parameters: ClaimParameters,
): ClaimParameters {
  const { direct, interiorMax, referenceKm2, windowDays } = parameters;
  if (
    ![direct, interiorMax, referenceKm2].every(
      (n) => Number.isFinite(n) && n > 0,
    ) ||
    direct <= interiorMax ||
    windowDays !== 30
  )
    throw new Error("invalidClaimParameters");
  return { ...parameters };
}
export function enclosureWeight(
  area: number,
  parameters: ClaimParameters = CONTROL_RULES,
) {
  validateClaimParameters(parameters);
  if (!Number.isFinite(area) || area <= 0) throw new Error("invalidFaceArea");
  return Math.min(
    parameters.interiorMax,
    (parameters.interiorMax * parameters.referenceKm2) / area,
  );
}
const legacyAnalysis = new WeakMap<Activity, ReturnType<typeof analyze>>();
export function activityContributions(
  activity: Activity,
  parameters: ClaimParameters = CONTROL_RULES,
) {
  validateClaimParameters(parameters);
  let geometry = activity;
  if (!activity.faces || activity.rulesVersion !== GEOMETRY_VERSION) {
    if (!legacyAnalysis.has(activity))
      legacyAnalysis.set(activity, analyze(activity.tracks));
    geometry = { ...activity, ...legacyAnalysis.get(activity)! };
  }
  const contributions = new Map<
    string,
    { kind: "route" | "enclosure"; score: number; faceId?: string }
  >();
  const eligible = new Set(geometry.influenced);
  for (const face of geometry.faces ?? []) {
    const score = enclosureWeight(face.areaKm2, parameters);
    for (const id of face.cells) {
      if (!eligible.has(id)) continue;
      const previous = contributions.get(id);
      // A recording contributes once: strongest enclosure wins; never sum overlaps.
      if (!previous || score > previous.score)
        contributions.set(id, { kind: "enclosure", score, faceId: face.id });
    }
  }
  for (const id of geometry.visited)
    contributions.set(id, { kind: "route", score: parameters.direct });
  return contributions;
}
export function competition(
  records: Activity[],
  asOf: string,
  parameters: ClaimParameters = CONTROL_RULES,
) {
  const rules = validateClaimParameters(parameters);
  const included = periodActivities(records, "30d", asOf);
  const cells = new Map<string, ControlSpot>();
  const summaries = Object.fromEntries(
    participantIds.map((id) => [
      id,
      { runs: 0, days: new Set<string>(), distanceKm: 0, areaKm2: 0 },
    ]),
  ) as Record<
    UserId,
    { runs: number; days: Set<string>; distanceKm: number; areaKm2: number }
  >;
  for (const activity of included) {
    const user = activityUser(activity),
      summary = summaries[user];
    summary.runs++;
    summary.days.add(activity.date);
    summary.distanceKm += activity.distanceKm;
    for (const [id, entry] of activityContributions(activity, rules)) {
      const spot: ControlSpot = cells.get(id) ?? {
        winner: user,
        contributions: {},
        totalScore: 0,
        participantCount: 0,
        leaders: [],
      };
      const contribution = spot.contributions[user] ?? {
        route: 0,
        enclosure: 0,
        score: 0,
        share: 0,
        sharePercent: 0,
        days: new Set<string>(),
      };
      if (entry.kind === "route") contribution.route++;
      else contribution.enclosure++;
      contribution.score += entry.score;
      contribution.days.add(activity.date);
      spot.contributions[user] = contribution;
      cells.set(id, spot);
    }
  }
  const owned: Record<UserId | "tie", string[]> = {
    a: [],
    b: [],
    c: [],
    tie: [],
  };
  for (const [id, spot] of cells) {
    const ranking = Object.entries(spot.contributions).sort(
      (a, b) => b[1]!.score - a[1]!.score,
    );
    spot.totalScore = ranking.reduce((total, [, c]) => total + c!.score, 0);
    spot.participantCount = ranking.length;
    spot.leaders = ranking
      .filter(([, c]) => Math.abs(ranking[0][1]!.score - c!.score) < 1e-9)
      .map(([user]) => user as UserId);
    spot.winner = spot.leaders.length > 1 ? "tie" : spot.leaders[0];
    // Largest remainder keeps whole percentages at 100 without changing scores or ties.
    const remainders = ranking
      .map(([user, c]) => {
        c!.share = c!.score / spot.totalScore;
        c!.sharePercent = Math.floor(c!.share * 100);
        return {
          user: user as UserId,
          remainder: c!.share * 100 - c!.sharePercent,
        };
      })
      .sort(
        (a, b) => b.remainder - a.remainder || a.user.localeCompare(b.user),
      );
    const remaining =
      100 - ranking.reduce((total, [, c]) => total + c!.sharePercent, 0);
    for (const { user } of remainders.slice(0, remaining))
      spot.contributions[user]!.sharePercent++;
    owned[spot.winner].push(id);
  }
  for (const id of participantIds) summaries[id].areaKm2 = areaKm2(owned[id]);
  return {
    cells,
    parameters: rules,
    summaries,
    tiedAreaKm2: areaKm2(owned.tie),
    runCount: included.length,
    asOf,
  };
}
export function controlGeoJSON(data: Competition) {
  const geo = cellsGeoJSON([...data.cells.keys()]);
  for (const f of geo.features)
    f.properties = {
      ...f.properties,
      winner: data.cells.get(f.properties!.id)!.winner,
    };
  return geo;
}
export function shiftDate(date: string, days: number) {
  return new Date(Date.parse(`${date}T12:00:00Z`) + days * 86400000)
    .toISOString()
    .slice(0, 10);
}
