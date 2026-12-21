import { attempt } from "dtaw-common/core";
import { CONFIG } from "../config";
import { DesignError } from "./designError";
import type { Evaluation } from "../evaluate";
import { fitJoint } from "../joint/fitJoint";
import { jointLayoutDefaults } from "../joint/fitJoint";
import type { Edge } from "../joint/joint";
import type { JointType } from "../joint/joint";
import { edgeMitered } from "../joint/joint";
import { suggestedMiter } from "../joint/jointFrame";
import type { EndPinRule } from "../layout/layout";
import type { SpacedLayout } from "../layout/layout";
import { endPinWidthOf } from "../layout/layoutDefaults";
import { pinRange } from "../layout/layoutDefaults";
import { pinWidthOf } from "../layout/layoutDefaults";
import { spacedTailCount } from "../layout/layoutDefaults";
import { customTailWeights } from "../layout/layoutPlan";
import { checkDesign } from "./checkDesign";
import type { BoardRole } from "./design";
import type { Design } from "./design";
import type { SettledDesign } from "./design";
import { settle } from "./design";
import { suggestedThickness } from "./design";

/**
 * The value each optional field takes, or is offered, given the rest of a design: what a field
 * left out follows, and what a field that must be set starts from. Lengths are in millimeters.
 */
export interface Suggestions {
  readonly slope: number;
  /** 0: nothing stands proud unless asked. */
  readonly proud: number;
  /** The chamfer that fits the proud ends; undefined when the design doesn't fit. */
  readonly chamfer: number | undefined;
  /** Each board's thickness: 3⁄4″, or the other board's when the joint has a miter and that is set. */
  readonly thickness: Readonly<Record<BoardRole, number>>;
  /** Each board's species. */
  readonly species: Readonly<Record<BoardRole, string>>;
  /**
   * The lap for the design's joint: a third of the pin board's thickness for each of a secret
   * mitered joint's laps, a quarter for a half-blind lap.
   */
  readonly lap: number;
  /**
   * Each edge's miter: a quarter of the width the other edge's miter leaves, at most the pin
   * board's thickness.
   */
  readonly miter: Readonly<Record<Edge, number>>;
  /**
   * The distance from each edge to the first pin of a secret mitered joint, at the baseline: half
   * the width of a tail of its even layout, the tails and full pins sharing the whole width.
   */
  readonly edge: number;
  /** About one tail per `CONFIG.tailSpacing` of dovetailed width, counting any half tails. */
  readonly tails: number;
  /**
   * The interior pin width at the baseline: `CONFIG.pinWidthRatio` of the pin board, or for a
   * random layout with its pins all the same width, as they are by default, at least wide enough
   * to keep `CONFIG.randomPinEnd` at the end of the tail board.
   */
  readonly pinWidth: number;
  /**
   * The joint's end pin rule from `CONFIG.endPins`: full on half-blind and mitered half-blind
   * joints, half on others.
   */
  readonly endPins: EndPinRule;
  /**
   * The end pins' width as the layout's end pin choice makes them, or as given for custom end
   * pins; what custom end pins start from.
   */
  readonly endPinWidth: number;
  readonly ratio: number;
  readonly seed: number;
  readonly pinWidthMin: number;
  readonly pinWidthMax: number;
  readonly variation: number;
  /** A full tail's relative width in a custom layout. */
  readonly tailWeight: number;
  /**
   * Each tail's relative width in the design's custom layout, half tails included: 1 for a full
   * tail and half that for a half tail. Empty for other layouts.
   */
  readonly tailWeights: ReadonlyArray<number>;
}

/**
 * The lap suggested for a joint of the given type: `CONFIG.secretLapRatio` of the pin board's
 * thickness for each of a secret mitered joint's laps, `CONFIG.lapRatio` for a half-blind lap.
 */
export function suggestedLap(design: SettledDesign, type: JointType): number {
  const ratio = type === "secret_mitered" ? CONFIG.secretLapRatio : CONFIG.lapRatio;
  return design.pinBoard.thickness * ratio;
}

function halfTailEdge(design: SettledDesign, layout: SpacedLayout): number {
  const type = "secret_mitered";
  const defaults = jointLayoutDefaults({
    ...design,
    joint: { type, lap: suggestedLap(design, type) },
  });
  const shares = spacedTailCount(layout, defaults) + 1;
  const pins = shares * pinWidthOf(layout, defaults);
  return Math.max(0, design.width - pins) / (2 * shares);
}

function fittedChamfer(design: Design, evaluation: Evaluation): number | undefined {
  if (evaluation.kind === "fitted") {
    return evaluation.suggestedChamfer;
  }
  const unset: Design = { ...design, chamfer: undefined };
  const chamfer = attempt(() => fitJoint(checkDesign(unset)).chamfer, DesignError);
  return chamfer instanceof DesignError ? undefined : chamfer;
}

/** The number of tails suggested for a design: the {@link Suggestions} `tails`. */
export function suggestedTails(design: Design): number {
  return jointLayoutDefaults(settle(design)).tails;
}

/**
 * The suggested value of every optional field of a design, given the rest of it and its
 * `evaluation`, which must be `evaluate(design)`.
 */
export function suggestions(design: Design, evaluation: Evaluation): Suggestions {
  const settled = settle(design);
  const defaults = jointLayoutDefaults(settled);
  const { joint, layout } = settled;
  const spaced: SpacedLayout = layout.type === "custom" ? { type: "even" } : layout;
  return {
    slope: CONFIG.slope,
    proud: CONFIG.proud,
    chamfer: settled.proud > 0 ? fittedChamfer(design, evaluation) : 0,
    thickness: {
      tail: suggestedThickness(design, design.pinBoard),
      pin: suggestedThickness(design, design.tailBoard),
    },
    species: { tail: CONFIG.tailSpecies, pin: CONFIG.pinSpecies },
    lap: suggestedLap(settled, joint.type),
    miter: {
      top: suggestedMiter(settled, edgeMitered(joint) ? (joint.bottom ?? 0) : 0),
      bottom: suggestedMiter(settled, edgeMitered(joint) ? (joint.top ?? 0) : 0),
    },
    edge: halfTailEdge(settled, spaced),
    tails: defaults.tails,
    pinWidth:
      spaced.type === "random" ? pinRange({ type: "random" }, defaults).low : defaults.pinWidth,
    endPins: defaults.endPins,
    endPinWidth: endPinWidthOf(spaced, defaults),
    ratio: CONFIG.graduatedRatio,
    seed: CONFIG.randomSeed,
    pinWidthMin: pinRange(
      {
        type: "random",
        samePins: false,
        pinWidthMax: spaced.type === "random" ? spaced.pinWidthMax : undefined,
      },
      defaults,
    ).low,
    pinWidthMax: pinRange(
      {
        type: "random",
        samePins: false,
        pinWidthMin: spaced.type === "random" ? spaced.pinWidthMin : undefined,
      },
      defaults,
    ).high,
    variation: CONFIG.randomVariation,
    tailWeight: CONFIG.tailWeight,
    tailWeights:
      layout.type === "custom"
        ? customTailWeights(layout.pinWidths.length, defaults.halfTails)
        : [],
  };
}
