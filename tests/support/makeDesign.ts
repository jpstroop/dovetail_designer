import { CONFIG } from "../../src/core/config";
import type { Design } from "../../src/core/design/design";
import type { Fitted } from "../../src/core/evaluate";
import { evaluate } from "../../src/core/evaluate";
import type { Joint } from "../../src/core/joint/joint";
import { hasMiter } from "../../src/core/joint/joint";
import type { Layout } from "../../src/core/layout/layout";
import type { Units } from "../../src/core/units/length";

/** A length of `value` inches, in millimeters. */
export function inches(value: number): number {
  return value * CONFIG.inch;
}

/** Choices for a test design, in inches. */
export interface DesignOptions {
  readonly joint?: Joint | undefined;
  readonly layout?: Layout | undefined;
  readonly width?: number | undefined;
  readonly tailThickness?: number | undefined;
  readonly pinThickness?: number | undefined;
  readonly proud?: number | undefined;
  readonly chamfer?: number | undefined;
  readonly species?: string | undefined;
  readonly units?: Units | undefined;
}

/**
 * A design for tests: a 6″ through joint in a 1⁄2″ tail board and a 3⁄4″ pin board, with four even
 * tails and 1⁄2″ pins unless told otherwise. A joint with a miter gets a tail board as thick as the
 * pin board unless told otherwise.
 */
export function makeDesign(options: DesignOptions = {}): Design {
  const joint = options.joint ?? { type: "through" };
  const tailThickness = options.tailThickness ?? (hasMiter(joint) ? options.pinThickness : 0.5);
  return {
    units: options.units ?? "in",
    width: inches(options.width ?? 6),
    proud: inches(options.proud ?? 0),
    chamfer: options.chamfer === undefined ? undefined : inches(options.chamfer),
    tailBoard: { thickness: inches(tailThickness ?? 0.75), species: options.species },
    pinBoard: { thickness: inches(options.pinThickness ?? 0.75), species: options.species },
    joint,
    layout: options.layout ?? { type: "even", tails: 4, pinWidth: inches(0.5) },
  };
}

/**
 * A mitered joint with a 3⁄4″ miter at the top, the bottom or both, as asked, and a half tail
 * beside each.
 */
export function halfTailJoint(top = true, bottom = true): Joint {
  return {
    type: "mitered",
    top: top ? inches(0.75) : undefined,
    bottom: bottom ? inches(0.75) : undefined,
    miterStyle: "half_tail",
  };
}

/** A secret mitered joint with a lap of `lap` inches, 3⁄16″ unless told otherwise. */
export function secretJoint(lap = 0.1875): Joint {
  return { type: "secret_mitered", lap: inches(lap) };
}

/** A test design's evaluation, which must fit. */
export function fittedOf(design: Design): Fitted {
  const evaluation = evaluate(design);
  if (evaluation.kind === "failed") {
    throw new Error(evaluation.message);
  }
  return evaluation;
}
