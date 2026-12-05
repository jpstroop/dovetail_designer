import type { Lift } from "./bevel";
import type { Quad } from "./point";
import type { Wedge } from "./solid";

/** Places a point (y, z) of a section in the tail board's face plane at depth x. */
export const alongX: Lift = ([y, z], x) => [x, y, z];

/**
 * The part of a section's piece on the tail board's side of the corner-to-corner miter, from
 * x = `from` to x = `to`: its base lies on the baseline and it tapers to a ridge where the
 * section's end meets the miter, at x = `from`.
 */
export function tailSideWedge(section: Quad, from: number, to: number): Wedge {
  const [low, high, highEnd, lowEnd] = section;
  return {
    kind: "wedge",
    base: [alongX(low, from), alongX(low, to), alongX(high, to), alongX(high, from)],
    ridge: [alongX(lowEnd, from), alongX(highEnd, from)],
  };
}

/**
 * The part of a section's piece on the pin board's side of the corner-to-corner miter, from
 * x = `from` to x = `to`: its base lies on the section's end and it tapers to a ridge where the
 * baseline meets the miter, at x = `to`.
 */
export function pinSideWedge(section: Quad, from: number, to: number): Wedge {
  const [low, high, highEnd, lowEnd] = section;
  return {
    kind: "wedge",
    base: [alongX(lowEnd, from), alongX(lowEnd, to), alongX(highEnd, to), alongX(highEnd, from)],
    ridge: [alongX(low, to), alongX(high, to)],
  };
}
