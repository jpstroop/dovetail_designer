import { CONFIG } from "../config";
import type { Joint } from "../joint/joint";
import { hasMiter } from "../joint/joint";
import type { Layout } from "../layout/layout";
import type { Units } from "../units/length";

/** One of the two boards meeting at the corner, with only the fields that were set. */
export interface Board {
  /**
   * Thickness in millimeters; when left out, the other board's if the joint has a miter and the
   * other's is set, else 3⁄4″.
   */
  readonly thickness?: number | undefined;
  /** A named wood or a `#rrggbb` color; ash tails and walnut pins when left out. */
  readonly species?: string | undefined;
}

/**
 * A dovetail corner as the user set it. Lengths are in millimeters whatever the units, which
 * only decide how lengths are read and shown. A field left out follows its default or suggestion.
 */
export interface Design {
  readonly units: Units;
  /** Width of the joint, across the boards. */
  readonly width: number;
  /** The slope's run N, for a slope of 1:N; `CONFIG.slope` when left out. */
  readonly slope?: number | undefined;
  /**
   * How far exposed pins and tails stand proud of the mating faces; `CONFIG.proud` when left out.
   */
  readonly proud?: number | undefined;
  /**
   * The 45° chamfer around every proud end; `CONFIG.chamferDefaultRatio` of the proud, made smaller
   * to fit, when left out.
   */
  readonly chamfer?: number | undefined;
  readonly tailBoard: Board;
  readonly pinBoard: Board;
  readonly joint: Joint;
  readonly layout: Layout;
}

/** A board with its defaults filled in. */
export interface SettledBoard {
  readonly thickness: number;
  readonly species: string;
}

/**
 * A design with every default filled in except the layout's and the chamfer's, which depend on
 * how the joint is fitted.
 */
export interface SettledDesign {
  readonly units: Units;
  readonly width: number;
  readonly slope: number;
  readonly proud: number;
  /** The chamfer as given, or undefined for the default. */
  readonly chamfer: number | undefined;
  readonly tailBoard: SettledBoard;
  readonly pinBoard: SettledBoard;
  readonly joint: Joint;
  readonly layout: Layout;
}

/** A design of the given width with every other field left to its default. */
export function newDesign(width: number, units: Units): Design {
  return {
    units,
    width,
    tailBoard: {},
    pinBoard: {},
    joint: { type: "through" },
    layout: { type: "even" },
  };
}

/** The tail board or the pin board. */
export type BoardRole = "tail" | "pin";

/**
 * The thickness a board gets when its own is left out: the other board's when the joint has a
 * miter and the other's is set, so the miter is a true 45°, and 3⁄4″ otherwise.
 */
export function suggestedThickness(design: Design, other: Board): number {
  return (hasMiter(design.joint) ? other.thickness : undefined) ?? CONFIG.boardThickness;
}

function settleBoard(design: Design, board: Board, other: Board, species: string): SettledBoard {
  return {
    thickness: board.thickness ?? suggestedThickness(design, other),
    species: board.species ?? species,
  };
}

/**
 * A design with every default filled in: the slope, the proud, and each board's thickness and
 * species.
 */
export function settle(design: Design): SettledDesign {
  return {
    units: design.units,
    width: design.width,
    slope: design.slope ?? CONFIG.slope,
    proud: design.proud ?? CONFIG.proud,
    chamfer: design.chamfer,
    tailBoard: settleBoard(design, design.tailBoard, design.pinBoard, CONFIG.tailSpecies),
    pinBoard: settleBoard(design, design.pinBoard, design.tailBoard, CONFIG.pinSpecies),
    joint: design.joint,
    layout: design.layout,
  };
}
