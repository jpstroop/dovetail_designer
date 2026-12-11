import { SLIDERS } from "./sliders";

/** A fresh seed for a random layout: any of the slider's seeds but the current one. */
export function nextSeed(current: number, random: number): number {
  const count = SLIDERS.seed.max + 1;
  return (current + 1 + Math.floor(random * (count - 1))) % count;
}
