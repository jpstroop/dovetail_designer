import { CONFIG } from "../../core/config";
import type { LengthQuantity } from "../../core/questions/quantity";
import type { Quantity } from "../../core/questions/quantity";
import type { Units } from "../../core/units/length";

/** A slider's range and step, in the units it is shown in. */
export interface SliderRange {
  readonly min: number;
  readonly max: number;
  readonly step: number;
}

/** A length slider's range in each unit system: inches and millimeters. */
export type LengthRanges = Readonly<Record<Units, SliderRange>>;

/**
 * Every quantity's slider range and step: lengths in inches and millimeters, other numbers as they
 * are.
 */
export const SLIDERS = {
  width: { in: { min: 1, max: 36, step: 1 / 16 }, mm: { min: 25, max: 900, step: 1 } },
  thickness: { in: { min: 1 / 8, max: 2, step: 1 / 64 }, mm: { min: 3, max: 50, step: 0.5 } },
  proud: { in: { min: 0, max: 1 / 4, step: 1 / 64 }, mm: { min: 0, max: 6, step: 0.1 } },
  chamfer: { in: { min: 0, max: 1 / 8, step: 1 / 64 }, mm: { min: 0, max: 3, step: 0.1 } },
  lap: { in: { min: 1 / 32, max: 1, step: 1 / 64 }, mm: { min: 1, max: 25, step: 0.5 } },
  miter: { in: { min: 1 / 16, max: 6, step: 1 / 16 }, mm: { min: 1, max: 150, step: 1 } },
  pinWidth: { in: { min: 1 / 32, max: 2, step: 1 / 64 }, mm: { min: 1, max: 50, step: 0.5 } },
  slope: { min: 3, max: 14, step: 0.5 },
  tails: { min: 1, max: 20, step: 1 },
  ratio: { min: 0.5, max: 3, step: 0.05 },
  seed: { min: 0, max: CONFIG.seeds - 1, step: 1 },
  variation: { min: 0, max: 0.95, step: 0.05 },
  tailWeight: { min: 0.25, max: 4, step: 0.05 },
} as const satisfies Readonly<
  Record<LengthQuantity, LengthRanges> & Record<Exclude<Quantity, LengthQuantity>, SliderRange>
>;
