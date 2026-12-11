import { CONFIG } from "../config";
import type { SettledDesign } from "../design/design";
import { speciesColor } from "../boards/species";
import type { FittedJoint } from "../joint/fitJoint";
import type { JointSections } from "../joint/jointSections";
import { acrossWidth } from "./cornerPieces";
import { jointPieces } from "./cornerPieces";
import type { Point3 } from "./point";
import { rectangle } from "./point";
import type { Solid } from "./solid";

/** One board of the corner: convex pieces that together make its shape, and its wood's color. */
export interface CornerBoard {
  readonly solids: ReadonlyArray<Solid>;
  readonly color: string;
}

/**
 * Both boards of the corner, assembled, in millimeters: the joint width runs along z, the tail
 * board's thickness along x from its outside face at x = 0, and the pin board's along y from its
 * outside face at y = 0. Each board runs past the joint by a length proportional to the width.
 */
export interface Corner {
  readonly tailBoard: CornerBoard;
  readonly pinBoard: CornerBoard;
  /** How far the tail board moves to take the joint apart. */
  readonly explode: Point3;
}

/** Builds both boards of a fitted joint as convex pieces, ready to draw in 3D. */
export function buildCorner(
  design: SettledDesign,
  fitted: FittedJoint,
  sections: JointSections,
): Corner {
  const tail = design.tailBoard.thickness;
  const pin = design.pinBoard.thickness;
  const width = design.width;
  const reach = CONFIG.extensionRatio * width;
  const joint = jointPieces(design, fitted, sections);
  return {
    tailBoard: {
      solids: [acrossWidth(rectangle([0, tail], [pin, pin + reach]), [0, width]), ...joint.tail],
      color: speciesColor(design.tailBoard.species),
    },
    pinBoard: {
      solids: [acrossWidth(rectangle([tail, tail + reach], [0, pin]), [0, width]), ...joint.pin],
      color: speciesColor(design.pinBoard.species),
    },
    explode: [-width * CONFIG.explodeRatio, 0, 0],
  };
}
