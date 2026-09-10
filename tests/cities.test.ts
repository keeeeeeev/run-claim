import { describe, it, expect } from "vitest";
import {
  inferCity,
  resolveCity,
  defaultCity,
  activityCity,
  cityChoices,
} from "../src/cities";
import { samples } from "../src/samples";
import { backupData, readBackup } from "../src/storage";
import type { Activity } from "../src/types";
const beijing = resolveCity("Beijing"),
  shanghai = resolveCity("上海");
const run = (city = beijing, date = "2026-09-10"): Activity => ({
  ...samples[0],
  id: crypto.randomUUID(),
  source: "gpx",
  city,
  date,
});
describe("city organization", () => {
  it("suggests metro cities locally and leaves remote areas unassigned", () => {
    expect(inferCity([[{ lat: 40.015, lon: 116.385 }]]).nameEn).toBe("Beijing");
    expect(inferCity([[{ lat: 31.23, lon: 121.47 }]]).nameEn).toBe("Shanghai");
    expect(inferCity([[{ lat: 22.55, lon: 114.06 }]]).nameEn).toBe("Shenzhen");
    expect(inferCity([[{ lat: 0, lon: -140 }]]).id).toBe("unassigned");
  });
  it("defaults to latest run city, remembers all or a valid choice, and recovers after deletion", () => {
    const records = [run(beijing, "2026-09-10"), run(shanghai, "2026-09-08")];
    expect(defaultCity(records, "latest")).toBe(beijing.id);
    expect(defaultCity(records, "all")).toBe("all");
    expect(defaultCity(records, shanghai.id)).toBe(shanghai.id);
    expect(defaultCity(records, "deleted-city")).toBe(beijing.id);
    expect(defaultCity([], "deleted-city")).toBe("all");
  });
  it("uses run time rather than import order for same-day defaults", () => {
    const morning = {
      ...run(beijing),
      createdAt: "2026-09-11T20:00:00Z",
      tracks: [[{ lat: 40, lon: 116, time: "2026-09-10T06:00:00+08:00" }]],
    };
    const evening = {
      ...run(shanghai),
      createdAt: "2026-09-11T06:00:00Z",
      tracks: [[{ lat: 31, lon: 121, time: "2026-09-10T18:00:00+08:00" }]],
    };
    expect(defaultCity([morning, evening], "latest")).toBe(shanghai.id);
  });
  it("groups bilingual names under the same identity and permits custom cities", () => {
    expect(resolveCity("北京").id).toBe(beijing.id);
    const records = [run(beijing), run(resolveCity("北京")), run(shanghai)];
    expect(cityChoices(records).map((c) => c.count)).toEqual([2, 1]);
    expect(resolveCity("  My hometown  ").name).toBe("My hometown");
    expect(resolveCity("my hometown").id).toBe(resolveCity("My hometown").id);
  });
  it("restores corrected city metadata and infers a city for legacy backups", async () => {
    const [corrected] = await readBackup(backupData([run(shanghai)]));
    expect(activityCity(corrected).id).toBe(shanghai.id);
    const old = run();
    delete old.city;
    const [restored] = await readBackup(backupData([old]));
    expect(activityCity(restored).nameEn).toBe("Beijing");
  });
});
