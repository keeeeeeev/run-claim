export type Locale = "zh" | "en";
export type Theme = "system" | "light" | "dark";
export type Point = { lat: number; lon: number; time?: string };
export type Track = Point[];
export type Analysis = {
  distanceKm: number;
  visited: string[];
  influenced: string[];
  loops: number;
  warnings: string[];
};
export type Activity = Analysis & {
  id: string;
  fingerprint: string;
  name: string;
  nameEn?: string;
  date: string;
  source: "gpx" | "fit" | "tcx" | "sample";
  activityType: "running";
  tracks: Track[];
  createdAt: string;
  rulesVersion: "0.1" | "0.2";
};
