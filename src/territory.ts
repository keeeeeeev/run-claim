import { competition, type Competition, type ControlSpot } from "./competition";
import { areaKm2 } from "./engine";
import type { UserId } from "./participants";
import type { Activity } from "./types";
export type TerritoryFilter = "all" | "mine" | "near";
// A deliberately conservative discovery hint, not a promise or training target.
export function canLead(spot: ControlSpot, user: UserId, direct: number) {
  const own = spot.contributions[user];
  const other = Math.max(
    0,
    ...Object.entries(spot.contributions)
      .filter(([id]) => id !== user)
      .map(([, c]) => c!.score),
  );
  return (
    !!own &&
    own.share >= 0.2 &&
    spot.winner !== user &&
    own.score + direct > other + 1e-9
  );
}
export function territoryData(
  data: Competition,
  user: UserId,
  filter: TerritoryFilter,
): Competition {
  return {
    ...data,
    cells: new Map(
      [...data.cells].filter(
        ([, spot]) =>
          filter === "all" ||
          (filter === "mine"
            ? !!spot.contributions[user]
            : canLead(spot, user, data.parameters.direct)),
      ),
    ),
  };
}
export function territoryUpdate(
  before: Activity[],
  added: Activity[],
  user: UserId,
  today: string,
) {
  const a = competition(before, today),
    b = competition([...before, ...added], today);
  const joined: string[] = [],
    increased: string[] = [],
    leading: string[] = [];
  let strengthened = false;
  for (const [id, spot] of b.cells) {
    const own = spot.contributions[user];
    if (!own) continue;
    const old = a.cells.get(id);
    if (
      old?.contributions[user] &&
      own.score > old.contributions[user]!.score + 1e-9
    )
      strengthened = true;
    if (!old?.contributions[user]) joined.push(id);
    else if (own.share > old.contributions[user]!.share + 1e-9)
      increased.push(id);
    if (spot.winner === user && old?.winner !== user) leading.push(id);
  }
  return {
    strengthened,
    joined: areaKm2(joined),
    increased: areaKm2(increased),
    leading: areaKm2(leading),
  };
}
