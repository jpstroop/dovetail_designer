/** How far a computed number may be from the exact one. */
export const TOLERANCE = 1e-9;

/** Whether `length` is a whole number of `step`s, within the tolerance. */
export function onStep(length: number, step: number): boolean {
  return Math.abs(length / step - Math.round(length / step)) < TOLERANCE;
}
