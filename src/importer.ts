import { GEOMETRY_VERSION } from "./engine";
import { activityUser } from "./participants";
import { suggestedName, runNames } from "./activity-names";
import { inferCity } from "./cities";
import { analyze, cleanTracks, meters, TrackError } from "./engine";
import type { Activity, Track, Point } from "./types";
export const MAX_FILE_BYTES = 50 * 1024 * 1024;
export const ACTIVITY_EXTENSIONS = ["gpx", "tcx", "fit"] as const;
export type ActivityFormat = (typeof ACTIVITY_EXTENSIONS)[number];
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
const elements = (node: Document | Element, name: string) => [
  ...node.getElementsByTagNameNS("*", name),
];
const content = (node: Element, name: string) =>
  elements(node, name)[0]?.textContent?.trim();
const numeric = (value?: string | null) =>
  value?.trim() ? Number(value) : NaN;
const isoTime = (value?: string | Date) =>
  value && Number.isFinite(new Date(value).getTime())
    ? new Date(value).toISOString()
    : undefined;
function xml(text: string, root: string, error: string) {
  if (text.length > MAX_FILE_BYTES) throw new TrackError("tooLarge");
  if (/<!DOCTYPE|<!ENTITY/i.test(text)) throw new TrackError(error);
  const doc = new DOMParser().parseFromString(text, "application/xml");
  if (
    doc.querySelector("parsererror") ||
    doc.documentElement.localName !== root
  )
    throw new TrackError(error);
  return doc;
}
async function activity(
  raw: Track[],
  source: ActivityFormat,
): Promise<Activity> {
  if (raw.reduce((n, t) => n + t.length, 0) > 50000)
    throw new TrackError("tooManyPoints");
  const { tracks, warnings } = cleanTracks(raw);
  const firstTime = tracks
    .flat()
    .find((p) => p.time && Number.isFinite(Date.parse(p.time)))?.time;
  const local = firstTime ? new Date(firstTime) : null;
  const date = local
    ? `${local.getFullYear()}-${String(local.getMonth() + 1).padStart(2, "0")}-${String(local.getDate()).padStart(2, "0")}`
    : "";
  const metrics = analyze(tracks);
  const automaticName = suggestedName(tracks);
  return {
    ...metrics,
    id: crypto.randomUUID(),
    fingerprint: await fingerprint(tracks, firstTime ?? ""),
    name: runNames[automaticName].en,
    automaticName,
    date,
    source,
    activityType: "running",
    tracks,
    createdAt: new Date().toISOString(),
    rulesVersion: GEOMETRY_VERSION,
    city: inferCity(tracks),
    warnings: [
      ...new Set([
        ...warnings,
        ...metrics.warnings,
        ...(!date ? ["noDate"] : []),
        ...(tracks.length > 1 ? ["recordingBreaks"] : []),
      ]),
    ],
  };
}
export async function parseGPX(
  text: string,
  filename: string,
): Promise<Activity> {
  const doc = xml(text, "gpx", "invalidGPX");
  let segments = elements(doc, "trkseg");
  if (!segments.length) segments = elements(doc, "rte");
  const raw = segments.map((seg) =>
    elements(seg, seg.localName === "rte" ? "rtept" : "trkpt").map((n) => ({
      lat: numeric(n.getAttribute("lat")),
      lon: numeric(n.getAttribute("lon")),
      time: content(n, "time"),
    })),
  );
  return activity(raw, "gpx");
}
export async function parseTCX(
  text: string,
  filename: string,
): Promise<Activity> {
  const doc = xml(text, "TrainingCenterDatabase", "invalidTCX");
  const activities = elements(doc, "Activity");
  if (activities.length > 1) throw new TrackError("multipleActivities");
  if (!activities.length) throw new TrackError("noTrack");
  const run = activities[0],
    sport = run.getAttribute("Sport");
  if (
    sport &&
    sport.toLowerCase() !== "running" &&
    sport.toLowerCase() !== "other"
  )
    throw new TrackError("notRunning");
  const tracks: Track[] = [];
  for (const lap of elements(run, "Lap")) {
    for (const [index, segment] of elements(lap, "Track").entries()) {
      const points = elements(segment, "Trackpoint").map((n) => ({
        lat: numeric(content(n, "LatitudeDegrees")),
        lon: numeric(content(n, "LongitudeDegrees")),
        time: isoTime(content(n, "Time")),
      }));
      if (!points.length) continue;
      // Laps partition one continuous run; separate Track elements still mark breaks.
      const previous = tracks.at(-1)?.at(-1),
        first = points[0];
      const seconds =
        previous?.time && first.time
          ? (Date.parse(first.time) - Date.parse(previous.time)) / 1000
          : NaN;
      if (
        index === 0 &&
        previous &&
        meters(previous, first) <= 100 &&
        seconds >= 0 &&
        seconds <= 120
      )
        tracks.at(-1)!.push(...points);
      else tracks.push(points);
    }
  }
  return activity(tracks, "tcx");
}
export async function parseFIT(
  buffer: ArrayBuffer,
  filename: string,
): Promise<Activity> {
  if (buffer.byteLength > MAX_FILE_BYTES) throw new TrackError("tooLarge");
  const { Decoder, Stream, Profile } = await import("@garmin/fitsdk");
  try {
    const decoder = new Decoder(Stream.fromArrayBuffer(buffer));
    if (!decoder.isFIT() || !decoder.checkIntegrity())
      throw new TrackError("invalidFIT");
    const tracks: Track[] = [];
    let current: Track = [],
      pointCount = 0,
      overflow = false;
    const flush = () => {
      if (current.length) tracks.push(current);
      current = [];
    };
    const { messages, errors } = decoder.read({
      mergeHeartRates: false,
      includeUnknownData: false,
      mesgListener: (number, rawMessage) => {
        const message = rawMessage as unknown as Record<string, unknown>;
        if (
          number === Profile.MesgNum.EVENT &&
          message.event === "timer" &&
          ["stop", "stopAll", "stopDisable", "stopDisableAll"].includes(
            String(message.eventType),
          )
        )
          flush();
        if (number === Profile.MesgNum.RECORD) {
          if (++pointCount > 50000) {
            overflow = true;
            throw new TrackError("tooManyPoints");
          }
          const point: Point = {
            lat:
              typeof message.positionLat === "number"
                ? (message.positionLat * 180) / 2147483648
                : NaN,
            lon:
              typeof message.positionLong === "number"
                ? (message.positionLong * 180) / 2147483648
                : NaN,
            time: isoTime(message.timestamp as Date | undefined),
          };
          current.push(point);
        }
      },
    });
    flush();
    if (overflow) throw new TrackError("tooManyPoints");
    if (errors.length) throw new TrackError("invalidFIT");
    if (messages.fileIdMesgs?.[0]?.type !== "activity")
      throw new TrackError("notActivityFIT");
    const sessions = messages.sessionMesgs ?? [];
    if (sessions.length > 1) throw new TrackError("multipleActivities");
    if (
      sessions.some(
        (s) => s.sport && s.sport !== "running" && s.sport !== "generic",
      )
    )
      throw new TrackError("notRunning");
    return await activity(tracks, "fit");
  } catch (error) {
    if (error instanceof TrackError) throw error;
    throw new TrackError("invalidFIT");
  }
}
export async function parseActivityFile(file: File): Promise<Activity> {
  if (file.size > MAX_FILE_BYTES) throw new TrackError("tooLarge");
  const extension = file.name.split(".").at(-1)?.toLowerCase();
  if (extension === "fit") return parseFIT(await file.arrayBuffer(), file.name);
  if (extension === "tcx") return parseTCX(await file.text(), file.name);
  if (extension === "gpx") return parseGPX(await file.text(), file.name);
  throw new TrackError("fileType");
}

// FIT semicircles can round across the decimal boundary used by older hashes.
// Match the same timestamp and point sequence within encoding precision too.
export function sameActivity(a: Activity, b: Activity) {
  if (activityUser(a) !== activityUser(b)) return false;
  if (a.fingerprint === b.fingerprint) return true;
  const firstTime = (value: Activity) =>
    value.tracks
      .flat()
      .find((p) => p.time && Number.isFinite(Date.parse(p.time)))?.time;
  const at = firstTime(a),
    bt = firstTime(b);
  if (
    !at ||
    !bt ||
    Date.parse(at) !== Date.parse(bt) ||
    a.tracks.length !== b.tracks.length
  )
    return false;
  return a.tracks.every(
    (track, i) =>
      track.length === b.tracks[i].length &&
      track.every(
        (p, j) =>
          Math.abs(p.lat - b.tracks[i][j].lat) < 1e-6 &&
          Math.abs(p.lon - b.tracks[i][j].lon) < 1e-6,
      ),
  );
}
