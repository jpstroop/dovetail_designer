import { CONFIG } from "../config";
import { speciesColor } from "../boards/species";
import type { SettledDesign } from "../design/design";
import type { Point2 } from "../geometry/point";
import type { JointSections } from "../joint/jointSections";
import type { Section } from "../joint/jointSections";

/** A filled outline of the layout drawing. */
export type Face = ReadonlyArray<Point2>;

/**
 * The true-scale view of the tail board's outside face, the pattern marked out on it, in the
 * drawing's coordinates: u runs across the pin board's thickness with its outside face at u = 0
 * and the tail board to the left, and v runs up the width.
 */
export interface LayoutView {
  /** The tail board's faces: the board beyond the joint, any miter bands and the tails. */
  readonly tails: ReadonlyArray<Face>;
  /** The pin board's faces: the pins and any lap. */
  readonly pins: ReadonlyArray<Face>;
  readonly tailColor: string;
  readonly pinColor: string;
}

function rectangle(u: readonly [number, number], v: readonly [number, number]): Face {
  return [
    [u[0], v[0]],
    [u[1], v[0]],
    [u[1], v[1]],
    [u[0], v[1]],
  ];
}

function face(section: Section): Face {
  return section.map(([y, z]) => [-y, z]);
}

/** The layout view of a fitted joint's outlines. */
export function layoutView(design: SettledDesign, sections: JointSections): LayoutView {
  const baseline = design.pinBoard.thickness;
  const width = design.width;
  const body = rectangle([-baseline - CONFIG.reachRatio * width, -baseline], [0, width]);
  const miters = sections.miters.map((band) => rectangle([-baseline, 0], band));
  const lap = sections.lap === undefined ? [] : [face(sections.lap)];
  return {
    tails: [body, ...miters, ...sections.tails.map(face)],
    pins: [...sections.pins.map(face), ...lap],
    tailColor: speciesColor(design.tailBoard.species),
    pinColor: speciesColor(design.pinBoard.species),
  };
}
