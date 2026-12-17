import { CONFIG } from "../config";
import type { Span } from "../geometry/point";
import type { Section } from "../joint/jointSections";
import { textWidth } from "./dimensionPlan";
import type { Note } from "./note";

const TEXT = "Lap";

function endSpan([, , high, low]: Section): Span {
  return [low[1], high[1]];
}

function lengthOf([low, high]: Span): number {
  return high - low;
}

function middleOf([low, high]: Span): number {
  return (low + high) / 2;
}

/**
 * Where the dimensions and the running distances carry lines across the lap, in order up the
 * width: from the sides of each pin's end.
 */
export function pinEndLines(pins: ReadonlyArray<Section>): ReadonlyArray<number> {
  return pins.flatMap(endSpan);
}

/**
 * The name of a joint's lap, set along it in text `fontSize` high, clear of the lines the marks
 * carry across the lap at `lines`, in order up the width. It goes where the text fits between two
 * lines, as near the middle of the width as it can: across from a tail's end, which is beside the
 * tail's center when a line runs from that, or where no tail has room, across from what is between
 * the tails. Where it fits nowhere, it goes in the widest space there is.
 */
export function lapNote(
  lap: Section,
  tails: ReadonlyArray<Section>,
  lines: ReadonlyArray<number>,
  fontSize: number,
): Note {
  const [[, bottom], [inside], [, top]] = lap;
  const middle = middleOf([bottom, top]);
  const tailEnds = tails.map(endSpan);
  const acrossTail = (spot: Span): boolean => {
    const at = middleOf(spot);
    return tailEnds.some(([low, high]) => at > low && at < high);
  };
  const spots = [bottom, ...lines].map((from, index): Span => [from, lines[index] ?? top]);
  const widest = Math.max(...spots.map(lengthOf));
  const needed = textWidth(TEXT, fontSize) + 2 * fontSize * CONFIG.figure.padRatio;
  const room = Math.min(needed, widest - CONFIG.sameLength);
  const roomy = spots.filter((spot) => lengthOf(spot) >= room);
  const beside = roomy.filter(acrossTail);
  const v = (beside.length > 0 ? beside : roomy)
    .map(middleOf)
    .reduce(
      (best, at) => (Math.abs(at - middle) < Math.abs(best - middle) ? at : best),
      Number.POSITIVE_INFINITY,
    );
  return { position: [-inside / 2, v], text: TEXT, anchor: "middle" };
}
