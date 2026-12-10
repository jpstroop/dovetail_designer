import { attempt } from "../attempt";
import { speciesColor } from "../boards/species";
import { CONFIG } from "../config";
import { DesignError } from "../designError";
import type { HalfTails } from "../joint/halfTails";
import { halfTailCount } from "../joint/halfTails";
import { halfTails } from "../joint/halfTails";
import type { Joint } from "../joint/joint";
import { evenOnly } from "../joint/joint";
import { hasMiter } from "../joint/joint";
import { jointName } from "../joint/joint";
import { nothingProud } from "../joint/joint";
import { jointFrame } from "../joint/jointFrame";
import type { Layout } from "../layout/layout";
import { formatLength } from "../units/length";
import type { Board } from "./design";
import type { Design } from "./design";
import { settle } from "./design";

function positive(value: number | undefined, field: string): void {
  if (value !== undefined && !(value > 0 && Number.isFinite(value))) {
    throw new DesignError("must be greater than zero", field);
  }
}

function notNegative(value: number | undefined, field: string): void {
  if (value !== undefined && !(value >= 0 && Number.isFinite(value))) {
    throw new DesignError("must not be negative", field);
  }
}

function whole(value: number | undefined, least: number, field: string): void {
  if (value !== undefined && !(Number.isSafeInteger(value) && value >= least)) {
    throw new DesignError(`must be a whole number of at least ${least}`, field);
  }
}

function checkBoard(board: Board, field: string): void {
  positive(board.thickness, `${field}.thickness`);
  const species = board.species;
  if (species === undefined) {
    return;
  }
  const problem = attempt(() => speciesColor(species), DesignError);
  if (problem instanceof DesignError) {
    throw new DesignError(problem.message, `${field}.species`);
  }
}

function checkJoint(joint: Joint): void {
  switch (joint.type) {
    case "through":
      return;
    case "mitered_half_blind":
      positive(joint.top, "joint.top");
      positive(joint.bottom, "joint.bottom");
      return;
    case "half_blind":
      positive(joint.lap, "joint.lap");
      return;
    case "secret_mitered":
      positive(joint.lap, "joint.lap");
      positive(joint.edge, "joint.edge");
      return;
    case "mitered":
      if (joint.top === undefined && joint.bottom === undefined) {
        throw new DesignError("a mitered joint needs a top miter, a bottom miter or both", "joint");
      }
      positive(joint.top, "joint.top");
      positive(joint.bottom, "joint.bottom");
  }
}

function weightsWanted(pins: number, ends: HalfTails): string {
  const halves = halfTailCount(ends);
  if (halves === 0) {
    return "needs exactly one fewer entry than pin_widths";
  }
  const extra = halves === 1 ? "one for the half tail" : "two for the half tails";
  return `needs ${pins - 1 + halves} entries, one for each tail: one fewer than pin_widths, plus ${extra}`;
}

function checkLayout(layout: Layout, ends: HalfTails): void {
  if (layout.type === "custom") {
    if (layout.pinWidths.length < 2) {
      throw new DesignError("needs at least 2 pins", "layout.pin_widths");
    }
    layout.pinWidths.forEach((width, index) => {
      positive(width, `layout.pin_widths.${index}`);
    });
    const weights = layout.tailWeights;
    if (weights === undefined) {
      return;
    }
    if (weights.length !== layout.pinWidths.length - 1 + halfTailCount(ends)) {
      throw new DesignError(weightsWanted(layout.pinWidths.length, ends), "layout.tail_weights");
    }
    weights.forEach((weight, index) => {
      positive(weight, `layout.tail_weights.${index}`);
    });
    return;
  }
  whole(layout.tails, 1, "layout.tails");
  positive(layout.endPinWidth, "layout.end_pin_width");
  switch (layout.type) {
    case "even":
      positive(layout.pinWidth, "layout.pin_width");
      return;
    case "graduated":
      positive(layout.pinWidth, "layout.pin_width");
      positive(layout.ratio, "layout.ratio");
      return;
    case "random": {
      whole(layout.seed, 0, "layout.seed");
      positive(layout.pinWidthMin, "layout.pin_width_min");
      positive(layout.pinWidthMax, "layout.pin_width_max");
      const variation = layout.variation;
      if (variation !== undefined && !(variation >= 0 && variation < 1)) {
        throw new DesignError("must be at least 0 and less than 1", "layout.variation");
      }
    }
  }
}

/**
 * Checks each of a design's fields on its own: lengths in range, whole numbers whole, species
 * known, the even layout for a joint that takes only that, and a custom layout's lists the right
 * lengths for its joint's half tails. Throws a {@link DesignError} naming the first field at
 * fault.
 */
export function checkFields(design: Design): void {
  positive(design.width, "width");
  positive(design.slope, "slope");
  notNegative(design.proud, "proud");
  notNegative(design.chamfer, "chamfer");
  checkBoard(design.tailBoard, "tail_board");
  checkBoard(design.pinBoard, "pin_board");
  checkJoint(design.joint);
  if (evenOnly(design.joint) && design.layout.type !== "even") {
    throw new DesignError(`${jointName(design.joint)} uses the even layout`, "layout.type");
  }
  checkLayout(design.layout, halfTails(design.joint));
}

/**
 * Checks a design's fields and the rules between them: a random layout's range the right way up,
 * a lap thinner than the pin board, or for a secret mitered joint than both boards, both boards
 * the same thickness for a joint with a miter, miters that leave room for the dovetails, nothing
 * proud on a mitered half-blind or a secret mitered joint, and a chamfer less than the proud and
 * only with a proud. Throws a {@link DesignError} for the first problem.
 */
export function checkDesign(design: Design): void {
  checkFields(design);
  const settled = settle(design);
  const { units, joint, layout, proud, chamfer, tailBoard, pinBoard } = settled;
  if (
    layout.type === "random" &&
    layout.pinWidthMin !== undefined &&
    layout.pinWidthMax !== undefined &&
    layout.pinWidthMax < layout.pinWidthMin
  ) {
    throw new DesignError("pin_width_max must not be less than pin_width_min", "layout");
  }
  if (joint.type === "half_blind" && joint.lap >= pinBoard.thickness) {
    throw new DesignError(
      `lap (${formatLength(joint.lap, units)}) must be thinner than the pin board ` +
        `(${formatLength(pinBoard.thickness, units)})`,
    );
  }
  if (
    joint.type === "secret_mitered" &&
    joint.lap >= Math.min(tailBoard.thickness, pinBoard.thickness)
  ) {
    throw new DesignError(
      `lap (${formatLength(joint.lap, units)}) must be thinner than the boards ` +
        `(${formatLength(Math.min(tailBoard.thickness, pinBoard.thickness), units)})`,
      "joint.lap",
    );
  }
  if (hasMiter(joint) && Math.abs(tailBoard.thickness - pinBoard.thickness) > CONFIG.sameLength) {
    throw new DesignError(
      "a mitered joint needs both boards the same thickness; make the pin board " +
        `${formatLength(tailBoard.thickness, units)}, like the tail board`,
      "pin_board.thickness",
    );
  }
  const frame = jointFrame(settled);
  if (frame.spanEnd <= frame.spanStart) {
    throw new DesignError("miters leave no width for the dovetails");
  }
  if (joint.type === "secret_mitered" && 2 * (joint.edge ?? 0) >= settled.width) {
    throw new DesignError("miters leave no width for the dovetails", "joint.edge");
  }
  if (nothingProud(joint)) {
    if ((design.proud ?? 0) > 0) {
      throw new DesignError(`nothing stands proud on ${jointName(joint)}; use 0`, "proud");
    }
    if ((design.chamfer ?? 0) > 0) {
      throw new DesignError(
        `nothing stands proud on ${jointName(joint)}, so there is nothing to chamfer`,
        "chamfer",
      );
    }
  }
  if (chamfer !== undefined && proud > 0 && proud <= chamfer) {
    throw new DesignError(
      `chamfer (${formatLength(chamfer, units)}) must be less than the proud ` +
        `(${formatLength(proud, units)})`,
    );
  }
  if (chamfer !== undefined && chamfer > 0 && proud <= 0) {
    throw new DesignError("chamfer needs proud: only ends that stand proud are chamfered");
  }
}
