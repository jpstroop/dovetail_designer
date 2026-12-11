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
import type { CustomLayout } from "../layout/layout";
import type { Layout } from "../layout/layout";
import type { SpacedLayout } from "../layout/layout";
import type { Units } from "../units/length";
import { formatLength } from "../units/length";
import { formatSlope } from "../units/slope";
import type { Board } from "./design";
import type { Design } from "./design";
import type { SettledDesign } from "./design";
import { settle } from "./design";

interface Bounds {
  readonly units: Units;
  readonly longest: number;
  readonly mostTails: number;
  readonly flattestSlope: number;
}

function positive(value: number | undefined, field: string): void {
  if (value !== undefined && !(value > 0 && Number.isFinite(value))) {
    throw new DesignError("must be greater than zero", field);
  }
}

function notTooLong(value: number | undefined, field: string, bounds: Bounds): void {
  if (value !== undefined && value > bounds.longest) {
    throw new DesignError(`must be at most ${formatLength(bounds.longest, bounds.units)}`, field);
  }
}

function positiveLength(value: number | undefined, field: string, bounds: Bounds): void {
  positive(value, field);
  notTooLong(value, field, bounds);
}

function notNegativeLength(value: number | undefined, field: string, bounds: Bounds): void {
  if (value !== undefined && !(value >= 0 && Number.isFinite(value))) {
    throw new DesignError("must not be negative", field);
  }
  notTooLong(value, field, bounds);
}

function whole(value: number | undefined, least: number, most: number, field: string): void {
  if (value !== undefined && !(Number.isSafeInteger(value) && value >= least)) {
    throw new DesignError(`must be a whole number of at least ${least}`, field);
  }
  if (value !== undefined && value > most) {
    throw new DesignError(`must be at most ${most}`, field);
  }
}

function checkSlope(slope: number | undefined, bounds: Bounds): void {
  positive(slope, "slope");
  if (slope !== undefined && slope < bounds.flattestSlope) {
    throw new DesignError(`must be no flatter than ${formatSlope(bounds.flattestSlope)}`, "slope");
  }
}

function checkBoard(board: Board, field: string, bounds: Bounds): void {
  positiveLength(board.thickness, `${field}.thickness`, bounds);
  const species = board.species;
  if (species === undefined) {
    return;
  }
  const problem = attempt(() => speciesColor(species), DesignError);
  if (problem instanceof DesignError) {
    throw new DesignError(problem.message, `${field}.species`);
  }
}

type Lengths = ReadonlyArray<readonly [number | undefined, string]>;

function jointLengths(joint: Joint): Lengths {
  switch (joint.type) {
    case "through":
      return [];
    case "half_blind":
      return [[joint.lap, "joint.lap"]];
    case "mitered":
      if (joint.top === undefined && joint.bottom === undefined) {
        throw new DesignError("a mitered joint needs a top miter, a bottom miter or both", "joint");
      }
      return [
        [joint.top, "joint.top"],
        [joint.bottom, "joint.bottom"],
      ];
    case "mitered_half_blind":
      return [
        [joint.top, "joint.top"],
        [joint.bottom, "joint.bottom"],
      ];
    case "secret_mitered":
      return [
        [joint.lap, "joint.lap"],
        [joint.edge, "joint.edge"],
      ];
  }
}

function checkJoint(joint: Joint, bounds: Bounds): void {
  for (const [value, field] of jointLengths(joint)) {
    positiveLength(value, field, bounds);
  }
}

function weightsWanted(pins: number, ends: HalfTails): string {
  const halves = halfTailCount(ends);
  if (halves === 0) {
    return "needs exactly one fewer entry than pin_widths";
  }
  const extra = halves === 1 ? "one for the half tail" : "two for the half tails";
  return (
    `needs ${pins - 1 + halves} entries, one for each tail: ` +
    `one fewer than pin_widths, plus ${extra}`
  );
}

function checkCustom(layout: CustomLayout, ends: HalfTails, bounds: Bounds): void {
  const pins = layout.pinWidths.length;
  if (pins < CONFIG.fewestPins) {
    throw new DesignError(`needs at least ${CONFIG.fewestPins} pins`, "layout.pin_widths");
  }
  if (pins > bounds.mostTails + 1) {
    throw new DesignError(`must have at most ${bounds.mostTails + 1} pins`, "layout.pin_widths");
  }
  layout.pinWidths.forEach((width, index) => {
    positiveLength(width, `layout.pin_widths.${index}`, bounds);
  });
  const weights = layout.tailWeights;
  if (weights === undefined) {
    return;
  }
  if (weights.length !== pins - 1 + halfTailCount(ends)) {
    throw new DesignError(weightsWanted(pins, ends), "layout.tail_weights");
  }
  weights.forEach((weight, index) => {
    positive(weight, `layout.tail_weights.${index}`);
  });
}

function checkSpaced(layout: SpacedLayout, bounds: Bounds): void {
  whole(layout.tails, 1, bounds.mostTails, "layout.tails");
  positiveLength(layout.endPinWidth, "layout.end_pin_width", bounds);
}

function layoutCheck(layout: Layout, ends: HalfTails, bounds: Bounds): () => void {
  switch (layout.type) {
    case "custom":
      return () => {
        checkCustom(layout, ends, bounds);
      };
    case "even":
      return () => {
        checkSpaced(layout, bounds);
        positiveLength(layout.pinWidth, "layout.pin_width", bounds);
      };
    case "graduated":
      return () => {
        checkSpaced(layout, bounds);
        positiveLength(layout.pinWidth, "layout.pin_width", bounds);
        positive(layout.ratio, "layout.ratio");
      };
    case "random":
      return () => {
        checkSpaced(layout, bounds);
        whole(layout.seed, 0, Number.POSITIVE_INFINITY, "layout.seed");
        positiveLength(layout.pinWidthMin, "layout.pin_width_min", bounds);
        positiveLength(layout.pinWidthMax, "layout.pin_width_max", bounds);
        const variation = layout.variation;
        if (variation !== undefined && !(variation >= 0 && variation < 1)) {
          throw new DesignError("must be at least 0 and less than 1", "layout.variation");
        }
      };
  }
}

function checkWithin(design: Design, bounds: Bounds): void {
  positiveLength(design.width, "width", bounds);
  checkSlope(design.slope, bounds);
  notNegativeLength(design.proud, "proud", bounds);
  notNegativeLength(design.chamfer, "chamfer", bounds);
  checkBoard(design.tailBoard, "tail_board", bounds);
  checkBoard(design.pinBoard, "pin_board", bounds);
  checkJoint(design.joint, bounds);
  if (evenOnly(design.joint) && design.layout.type !== "even") {
    throw new DesignError(`${jointName(design.joint)} uses the even layout`, "layout.type");
  }
  layoutCheck(design.layout, halfTails(design.joint), bounds)();
}

function raise(problem: DesignError | undefined): void {
  if (problem !== undefined) {
    throw problem;
  }
}

function lapProblem({ joint, units, tailBoard, pinBoard }: SettledDesign): DesignError | undefined {
  switch (joint.type) {
    case "through":
    case "mitered":
    case "mitered_half_blind":
      return undefined;
    case "half_blind":
      return joint.lap >= pinBoard.thickness
        ? new DesignError(
            `lap (${formatLength(joint.lap, units)}) must be thinner than the pin board ` +
              `(${formatLength(pinBoard.thickness, units)})`,
          )
        : undefined;
    case "secret_mitered": {
      const thinner = Math.min(tailBoard.thickness, pinBoard.thickness);
      return joint.lap >= thinner
        ? new DesignError(
            `lap (${formatLength(joint.lap, units)}) must be thinner than the boards ` +
              `(${formatLength(thinner, units)})`,
            "joint.lap",
          )
        : undefined;
    }
  }
}

function edgeProblem({ joint, width }: SettledDesign): DesignError | undefined {
  switch (joint.type) {
    case "through":
    case "half_blind":
    case "mitered":
    case "mitered_half_blind":
      return undefined;
    case "secret_mitered":
      return 2 * (joint.edge ?? 0) >= width
        ? new DesignError("miters leave no width for the dovetails", "joint.edge")
        : undefined;
  }
}

/**
 * Checks each of a design's fields on its own: lengths in range, whole numbers whole, species
 * known, the even layout for a joint that takes only that, and a custom layout's lists the right
 * lengths for its joint's half tails. Throws a {@link DesignError} naming the first field at
 * fault.
 */
export function checkFields(design: Design): void {
  checkWithin(design, {
    units: design.units,
    longest: Number.POSITIVE_INFINITY,
    mostTails: Number.POSITIVE_INFINITY,
    flattestSlope: 0,
  });
}

/**
 * Checks a design's fields and the rules between them. Beyond {@link checkFields}, it holds the
 * design to what can be worked out: no length over 1000″, no more than 1000 tails (1001 pins in a
 * custom layout) and no slope flatter than 1:0.001. Then a random layout's range the right way up,
 * a lap thinner than the pin board, or for a secret mitered joint than both boards, both boards
 * the same thickness for a joint with a miter, miters that leave room for the dovetails, nothing
 * proud on a mitered half-blind or a secret mitered joint, and a chamfer less than the proud and
 * only with a proud. Throws a {@link DesignError} for the first problem.
 */
export function checkDesign(design: Design): void {
  checkWithin(design, {
    units: design.units,
    longest: CONFIG.longest,
    mostTails: CONFIG.mostTails,
    flattestSlope: CONFIG.flattestSlope,
  });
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
  raise(lapProblem(settled));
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
  raise(edgeProblem(settled));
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
