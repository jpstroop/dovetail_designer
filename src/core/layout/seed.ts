import { CONFIG } from "../config";

/** A fresh seed for a random layout: any of the seeds offered but the current one. */
export function nextSeed(current: number, random: number): number {
  const count = CONFIG.seeds;
  return (current + 1 + Math.floor(random * (count - 1))) % count;
}
