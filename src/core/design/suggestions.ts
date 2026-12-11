import { attempt } from "../attempt";
import { CONFIG } from "../config";
import { DesignError } from "../designError";
import type { Evaluation } from "../evaluate";
import { fitJoint } from "../joint/fitJoint";
import { jointLayoutDefaults } from "../joint/fitJoint";
import type { Edge } from "../joint/joint";
import type { Joint } from "../joint/joint";
import type { JointType } from "../joint/joint";
import { edgeMitered } from "../joint/joint";
import { jointFrame } from "../joint/jointFrame";
import { suggestedMiter } from "../joint/jointFrame";
import type { EndPins } from "../layout/layout";
import type { Layout } from "../layout/layout";
import type { LayoutType } from "../layout/layout";
import type { LayoutDefaults } from "../layout/layoutDefaults";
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
  /** The interior pin width at the baseline: `CONFIG.pinWidthRatio` of the pin board. */
  readonly pinWidth: number;
  readonly endPins: EndPins;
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

function defaultsOf(design: SettledDesign): LayoutDefaults {
  return jointLayoutDefaults(design, jointFrame(design));
}

function suggestedLap(design: SettledDesign, type: JointType): number {
  const ratio = type === "secret_mitered" ? CONFIG.secretLapRatio : CONFIG.lapRatio;
  return design.pinBoard.thickness * ratio;
}

function halfTailEdge(design: SettledDesign, layout: SpacedLayout): number {
  const type = "secret_mitered";
  const defaults = defaultsOf({ ...design, joint: { type, lap: suggestedLap(design, type) } });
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
  return defaultsOf(settle(design)).tails;
}

/**
 * The suggested value of every optional field of a design, given the rest of it and its
 * `evaluation`, which must be `evaluate(design)`.
 */
export function suggestions(design: Design, evaluation: Evaluation): Suggestions {
  const settled = settle(design);
  const defaults = defaultsOf(settled);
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
    pinWidth: defaults.pinWidth,
    endPins: CONFIG.endPins,
    endPinWidth: endPinWidthOf(spaced, defaults),
    ratio: CONFIG.graduatedRatio,
    seed: CONFIG.randomSeed,
    pinWidthMin: pinRange(
      { type: "random", pinWidthMax: spaced.type === "random" ? spaced.pinWidthMax : undefined },
      defaults,
    ).low,
    pinWidthMax: pinRange(
      { type: "random", pinWidthMin: spaced.type === "random" ? spaced.pinWidthMin : undefined },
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

/** A joint of the given kind for a design, its required sizes set to their suggestions. */
export function jointOfType(design: Design, type: JointType): Joint {
  switch (type) {
    case "through":
      return { type };
    case "half_blind":
      return { type, lap: suggestedLap(settle(design), type) };
    case "mitered":
      return { type, bottom: suggestedMiter(settle(design), 0) };
    case "mitered_half_blind":
      return { type };
    case "secret_mitered":
      return { type, lap: suggestedLap(settle(design), type) };
  }
}

/**
 * A custom layout's suggested pin widths for `tails` full tails: half the pin board's thickness,
 * or half that for an end pin. A pin beside a half tail is a full pin.
 */
function customPinWidths(design: Design, tails: number): ReadonlyArray<number> {
  const { pinWidth, halfTails: ends } = defaultsOf(settle(design));
  const interior = Array.from({ length: tails - 1 }, () => pinWidth);
  const end = (half: boolean): number => (half ? pinWidth : pinWidth / 2);
  return [end(ends.bottom), ...interior, end(ends.top)];
}

/** A layout of the given kind for a design, a custom layout's pins set to their suggestions. */
export function layoutOfType(design: Design, type: LayoutType): Layout {
  if (type !== "custom") {
    return { type, endPins: undefined };
  }
  return { type, pinWidths: customPinWidths(design, defaultsOf(settle(design)).tails) };
}
