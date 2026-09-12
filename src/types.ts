export type Locale = "zh" | "en";
export type Theme = "system" | "light" | "dark";
export type Point = { lat: number; lon: number; time?: string };
export type Track = Point[];
export type ClaimFace = { id: string; areaKm2: number; cells: string[] };
export type Analysis = {
  faces: ClaimFace[];
  distanceKm: number;
  visited: string[];
  influenced: string[];
  loops: number;
  warnings: string[];
};
export type City = {
  id: string;
  name: string;
  nameEn: string;
  country?: string;
  lat?: number;
  lon?: number;
};
export type Activity = Omit<Analysis, "faces"> & {
  faces?: ClaimFace[];
  id: string;
  userId?: import("./participants").UserId;
  fingerprint: string;
  name: string;
  nameEn?: string;
  automaticName?: import("./activity-names").AutomaticName;
  date: string;
  city?: City;
  source: "gpx" | "fit" | "tcx" | "sample";
  activityType: "running";
  tracks: Track[];
  createdAt: string;
  deletedAt?: string;
  rulesVersion: "0.1" | "0.2" | "0.3" | "0.4" | "0.7A.2";
};
