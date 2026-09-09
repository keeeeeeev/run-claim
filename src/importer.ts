import { analyze, cleanTracks, TrackError } from "./engine";
import type { Activity, Track } from "./types";
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export async function fingerprint(tracks: Track[], time: string) {
  const normalized =
    JSON.stringify(
      tracks.map((t) => t.map((p) => [p.lat.toFixed(5), p.lon.toFixed(5)])),
    ) +
    "|" +
    time;
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(normalized),
  );
  return [...new Uint8Array(hash)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
export async function parseGPX(
  text: string,
  filename: string,
): Promise<Activity> {
  if (text.length > MAX_FILE_BYTES) throw new TrackError("tooLarge");
  if (/<!DOCTYPE|<!ENTITY/i.test(text)) throw new TrackError("invalidGPX");
  const doc = new DOMParser().parseFromString(text, "application/xml");
  if (
    doc.querySelector("parsererror") ||
    doc.documentElement.localName !== "gpx"
  )
    throw new TrackError("invalidGPX");
  let segments = [...doc.getElementsByTagNameNS("*", "trkseg")];
  if (!segments.length) segments = [...doc.getElementsByTagNameNS("*", "rte")];
  const raw: Track[] = segments.map((seg) =>
    [
      ...seg.getElementsByTagNameNS(
        "*",
        seg.localName === "rte" ? "rtept" : "trkpt",
      ),
    ].map((n) => ({
      lat: n.hasAttribute("lat") ? Number(n.getAttribute("lat")) : NaN,
      lon: n.hasAttribute("lon") ? Number(n.getAttribute("lon")) : NaN,
      time: n.getElementsByTagNameNS("*", "time")[0]?.textContent ?? undefined,
    })),
  );
  if (raw.reduce((s, t) => s + t.length, 0) > 50000)
    throw new TrackError("tooManyPoints");
  const { tracks, warnings } = cleanTracks(raw);
  const firstTime = tracks
    .flat()
    .find((p) => p.time && Number.isFinite(Date.parse(p.time)))?.time;
  const local = firstTime ? new Date(firstTime) : null;
  const date = local
    ? `${local.getFullYear()}-${String(local.getMonth() + 1).padStart(2, "0")}-${String(local.getDate()).padStart(2, "0")}`
    : "";
  const name =
    doc
      .getElementsByTagNameNS("*", "trk")[0]
      ?.getElementsByTagNameNS("*", "name")[0]?.textContent ||
    filename.replace(/\.gpx$/i, "");
  const metrics = analyze(tracks);
  return {
    ...metrics,
    id: crypto.randomUUID(),
    fingerprint: await fingerprint(tracks, firstTime ?? ""),
    name: name.slice(0, 100),
    date,
    source: "gpx",
    activityType: "running",
    tracks,
    createdAt: new Date().toISOString(),
    rulesVersion: "0.1",
    warnings: [
      ...new Set([
        ...warnings,
        ...metrics.warnings,
        ...(!date ? ["noDate"] : []),
      ]),
    ],
  };
}
