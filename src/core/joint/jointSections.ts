import type { SettledDesign } from "../design/design";
import type { Quad } from "../geometry/point";
import type { Part } from "../layout/pinLayout";
import type { PinLayout } from "../layout/pinLayout";
import type { Span } from "../layout/pinLayout";
import { edgesAt } from "../layout/pinLayout";
import type { JointFrame } from "./jointFrame";

/** An outline in the tail board's face plane, as (y, z) points. */
export type Section = Quad;

/**
 * The joint's outlines in the tail board's face plane. Each runs unchanged through the tail
 * board's thickness, so the same outlines build the boards and draw the tail board's face.
 */
export interface JointSections {
  /** Each pin, bottom to top. */
  readonly pins: ReadonlyArray<Section>;
  /** The lap of a half-blind joint, the pin board's material in front of the tails. */
  readonly lap: Section | undefined;
  /**
   * Each tail, bottom to top, any half tails included, with any proud allowance past the pin
   * board's face.
   */
  readonly tails: ReadonlyArray<Section>;
  /**
   * A secret mitered joint's plain miters at the edges, bottom then top, outlined like half
   * tails: square along the edge and sloped beside the pin; empty for every other joint.
   */
  readonly bands: ReadonlyArray<Section>;
  /** The z bands at the edges taken by a mitered joint's square-sided miters. */
  readonly miters: ReadonlyArray<Span>;
}

/**
 * How far a tail's side has moved outward from its baseline at depth `y`, measured like the
 * sections: the tail widens steadily from the baseline to its end.
 */
export function tailFlare(
  design: SettledDesign,
  frame: JointFrame,
  layout: PinLayout,
  y: number,
): number {
  const baseline = design.pinBoard.thickness;
  return (layout.inset * (baseline - y)) / (baseline - frame.tailStart);
}

/** The outlines of a fitted joint. */
export function jointSections(
  design: SettledDesign,
  frame: JointFrame,
  layout: PinLayout,
): JointSections {
  const baseline = design.pinBoard.thickness;
  const width = design.width;
  const narrow = frame.tailStart;
  const tailEnd = narrow - frame.tailProud;
  const flare = tailFlare(design, frame, layout, tailEnd);
  const pins = layout.pins.map((pin): Section => {
    const [low, high] = edgesAt(pin, layout.inset);
    return [
      [baseline, pin.low],
      [baseline, pin.high],
      [narrow, high],
      [narrow, low],
    ];
  });
  const lap: Section | undefined =
    frame.lap > 0
      ? [
          [0, 0],
          [frame.lap, 0],
          [frame.lap, width],
          [0, width],
        ]
      : undefined;
  const tailSection = (tail: Part): Section => {
    const [low, high] = edgesAt(tail, -flare);
    return [
      [baseline, tail.low],
      [baseline, tail.high],
      [tailEnd, high],
      [tailEnd, low],
    ];
  };
  const bands: ReadonlyArray<Span> = [
    [0, frame.spanStart],
    [frame.spanEnd, width],
  ];
  return {
    pins,
    lap,
    tails: layout.tails.map(tailSection),
    bands: layout.bands.map(tailSection),
    miters: bands.filter(([low, high]) => high > low),
  };
}
