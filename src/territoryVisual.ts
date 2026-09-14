import { controlGeoJSON, type Competition } from "./competition";
import type { UserId } from "./participants";
import type { TerritoryFilter } from "./territory";

// Display-only, fixed scale: filtering never changes a location's accumulation.
// A bounded curve keeps diluted interiors pale and repeated passages more opaque.
export function territoryOpacity(score: number, direct: number) {
  const value = Math.max(0, score);
  return 0.22 + (0.6 * value) / (value + direct);
}
export function territoryGeoJSON(
  data: Competition,
  user: UserId,
  filter: TerritoryFilter,
) {
  const geo = controlGeoJSON(data);
  for (const feature of geo.features) {
    const spot = data.cells.get(feature.properties!.id)!;
    const opacity = territoryOpacity(spot.totalScore, data.parameters.direct);
    feature.properties = {
      ...feature.properties,
      opacity:
        filter === "mine" && spot.winner !== user ? opacity * 0.55 : opacity,
    };
  }
  return geo;
}
