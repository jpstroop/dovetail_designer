import { DesignError } from "../designError";
import { plainNumber } from "./length";

const RATIO = /^\s*1\s*:\s*(\d+(?:\.\d+)?)\s*$/;

/**
 * Reads a slope written `1:N`, one unit sideways for every N of depth, returning N. Throws a
 * {@link DesignError} unless it is such text with N greater than zero.
 */
export function parseSlope(value: unknown): number {
  if (typeof value !== "string") {
    throw new DesignError(`expected a ratio such as "1:7", got ${JSON.stringify(value)}`);
  }
  const match = RATIO.exec(value);
  if (match === null) {
    throw new DesignError(`must look like "1:7", got ${JSON.stringify(value)}`);
  }
  const run = Number(match[1]);
  if (!(run > 0) || !Number.isFinite(run)) {
    throw new DesignError(`the run must be greater than zero, got ${JSON.stringify(value)}`);
  }
  return run;
}

/** A slope as text, such as `1:7` or `1:6.5`. */
export function formatSlope(run: number): string {
  return `1:${plainNumber(run)}`;
}

/** The angle of each sloped face away from square, in degrees. */
export function slopeDegrees(run: number): number {
  return (Math.atan(1 / run) * 180) / Math.PI;
}

/** How far a sloped face moves sideways across the given depth. */
export function slopeInset(run: number, depth: number): number {
  return depth / run;
}
