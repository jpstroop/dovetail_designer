import { DesignError } from "../designError";
import type { FieldPath } from "../document/fieldPath";
import type { Joint } from "../joint/joint";
import { formatLength } from "../units/length";
import type { SettledDesign } from "./design";

/** The problem with miters so wide that no width is left between them for the dovetails. */
export const NO_DOVETAIL_WIDTH = "miters leave no width for the dovetails";

/** Lengths a joint's fields give, each with the field it comes from, to check. */
export type JointLengths = ReadonlyArray<readonly [number | undefined, FieldPath]>;

/**
 * The lengths a joint's fields give, each with its field, to check. Throws a
 * {@link DesignError} for a mitered joint with neither miter.
 */
export function jointLengths(joint: Joint): JointLengths {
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

/**
 * The problem with a joint's lap, if any: a half-blind joint's lap must be thinner than the pin
 * board, and a secret mitered joint's thinner than both boards.
 */
export function lapProblem({
  joint,
  units,
  tailBoard,
  pinBoard,
}: SettledDesign): DesignError | undefined {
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

/**
 * The problem with a secret mitered joint's edge to first pin, if any: the plain miters at both
 * edges must leave width for the dovetails.
 */
export function edgeProblem({ joint, width }: SettledDesign): DesignError | undefined {
  switch (joint.type) {
    case "through":
    case "half_blind":
    case "mitered":
    case "mitered_half_blind":
      return undefined;
    case "secret_mitered":
      return 2 * (joint.edge ?? 0) >= width
        ? new DesignError(NO_DOVETAIL_WIDTH, "joint.edge")
        : undefined;
  }
}
