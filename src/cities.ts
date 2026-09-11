import data from "./data/cities.json";
import type { Activity, City, Locale, Track } from "./types";
export const cities: City[] = data.map((row) => ({
  id: `geonames:${row[0]}`,
  name: String(row[2]),
  nameEn: String(row[1]),
  country: String(row[3]),
  lat: Number(row[4]),
  lon: Number(row[5]),
}));
export const unassignedCity: City = {
  id: "unassigned",
  name: "未归类",
  nameEn: "Unassigned",
};
export const cityName = (city: City, locale: Locale) =>
  locale === "en" ? city.nameEn : city.name;
export function inferCity(tracks: Track[]): City {
  const point = tracks.find((t) => t.length)?.[0];
  if (!point) return unassignedCity;
  let closest: City = unassignedCity,
    best = 80 * 80;
  const cos = Math.cos((point.lat * Math.PI) / 180);
  for (const city of cities) {
    const y = (city.lat! - point.lat) * 111.2;
    const x = (((city.lon! - point.lon + 540) % 360) - 180) * 111.2 * cos;
    const distance = x * x + y * y;
    if (distance < best) {
      best = distance;
      closest = city;
    }
  }
  return closest;
}
export const activityCity = (activity: Activity) =>
  activity.city ?? inferCity(activity.tracks);
export function resolveCity(value: string): City {
  const text = value.trim().slice(0, 80);
  if (!text || text === unassignedCity.name || text === unassignedCity.nameEn)
    return unassignedCity;
  const canonical = text.normalize("NFKC").toLocaleLowerCase();
  return (
    cities.find((c) =>
      [
        c.name,
        c.nameEn,
        `${c.nameEn} (${c.country})`,
        `${c.name} (${c.country})`,
      ].some((n) => n.toLocaleLowerCase() === canonical),
    ) ?? { id: `custom:${canonical}`, name: text, nameEn: text }
  );
}
export function cityChoices(records: Activity[]) {
  const choices = new Map<string, { city: City; count: number }>();
  for (const activity of records) {
    const city = activityCity(activity);
    const previous = choices.get(city.id);
    choices.set(city.id, { city, count: (previous?.count ?? 0) + 1 });
  }
  return [...choices.values()];
}
export function newestRunFirst(a: Activity, b: Activity) {
  const timestamp = (run: Activity) =>
    run.tracks.flat().find((p) => p.time && Number.isFinite(Date.parse(p.time)))
      ?.time ?? run.createdAt;
  return (
    b.date.localeCompare(a.date) ||
    Date.parse(timestamp(b)) - Date.parse(timestamp(a)) ||
    b.createdAt.localeCompare(a.createdAt)
  );
}
export function defaultCity(records: Activity[], preference: string) {
  if (preference === "all") return "all";
  if (records.some((a) => activityCity(a).id === preference)) return preference;
  const latest = [...records].sort(newestRunFirst)[0];
  return latest ? activityCity(latest).id : "all";
}

export function mapCity(records: Activity[], preference: string) {
  const selected = defaultCity(
    records,
    preference === "all" ? "latest" : preference,
  );
  return selected === "all" ? "" : selected;
}
