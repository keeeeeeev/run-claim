import { samples } from "./samples";
import { shiftDate } from "./competition";
import type { Activity } from "./types";
export function competitionSamples(reference: string): Activity[] {
  const large = [24, 22, 20, 18].map((age, i) => ({
    ...samples[0],
    id: `control-a-${i}`,
    userId: "a" as const,
    date: shiftDate(reference, -age),
  }));
  const small = Array.from({ length: 20 }, (_, i) => ({
    ...samples[2],
    id: `control-b-${i}`,
    userId: "b" as const,
    date: shiftDate(reference, -i),
  }));
  return [...large, ...small];
}
