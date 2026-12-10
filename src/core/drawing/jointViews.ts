import { CONFIG } from "../config";
import type { SettledDesign } from "../design/design";
import type { Point2 } from "../geometry/point";
import type { Joint } from "../joint/joint";
import type { JointFrame } from "../joint/jointFrame";
import type { JointSections } from "../joint/jointSections";
import type { Section } from "../joint/jointSections";
import { cornerEnds } from "./cornerEnds";
import type { Note } from "./dimensionPlan";

/** A filled outline of the layout drawing. */
export type Face = ReadonlyArray<Point2>;

/**
 * One view of the layout drawing: the tail board's outside face, or its inside face for a joint
 * hidden on both faces, the pin board's end, both boards' rebated ends drawn apart, or the
 * top or bottom end of the corner.
 */
export type ViewName = "face" | "inside" | "pin_end" | "rebated" | "top_end" | "bottom_end";

/** How far right of the main view's dimensions the column of end views starts, in spacings. */
const COLUMN_SPACINGS = 6;

/** Space between the column of end views and the rebated ends, in dimension spacings. */
const REBATED_SPACINGS = 2;

/** The views a joint's layout drawing shows, the main one first. */
export function jointViewNames(joint: Joint): ReadonlyArray<ViewName> {
  switch (joint.type) {
    case "through":
      return ["face"];
    case "half_blind":
      return ["face", "top_end", "bottom_end"];
    case "mitered":
      return joint.top === undefined && joint.bottom === undefined
        ? ["face", "top_end", "bottom_end"]
        : ["face", "pin_end", "top_end", "bottom_end"];
    case "mitered_half_blind":
      return ["face", "pin_end", "top_end", "bottom_end"];
    case "secret_mitered":
      return ["inside", "top_end", "bottom_end", "rebated"];
  }
}

/**
 * Where the views beside the main one sit, in the drawing's millimeters: any pin board's end to
 * the right of the main view, its outside face at u = `shift` (0 without it); to the right of
 * that, clear of its dimensions, a column with the top end at the top and the bottom end at the
 * bottom, each with the pin board's outside face at u = `edge` and each board running `stub` past
 * the corner; and any rebated ends, the pin board's outside face at u = `rebated[0]` and the tail
 * board's outside face at v = `rebated[1]`, with the tail board drawn `apart` from the pin board
 * along both axes: in the middle of the column when there is room, or right of it.
 */
export interface ViewPlacement {
  readonly shift: number;
  readonly edge: number;
  readonly rebated: Point2;
  readonly apart: number;
  readonly stub: number;
  /** The spacing of the dimension columns, which sets the room left for titles. */
  readonly spacing: number;
}

/** Where a design's extra views sit, or undefined when its drawing has only the main view. */
export function viewPlacement(design: SettledDesign): ViewPlacement | undefined {
  const names = jointViewNames(design.joint);
  if (names.length === 1) {
    return undefined;
  }
  const sizes = CONFIG.dimensions;
  const spacing = design.width * sizes.fontRatio * sizes.columnSpacing;
  const pin = design.pinBoard.thickness;
  const tail = design.tailBoard.thickness;
  const width = design.width;
  const stub = pin / 2;
  const shift = names.includes("pin_end") ? 2 * spacing + pin : 0;
  const edge = shift + COLUMN_SPACINGS * spacing + pin + stub;
  const apart = Math.max(pin, tail) / 2 + stub;
  const depth = tail + stub;
  const rebated: Point2 =
    width - 2 * depth >= depth + apart + REBATED_SPACINGS * 2 * spacing
      ? [edge + apart, (width - spacing - depth + apart) / 2]
      : [edge + REBATED_SPACINGS * spacing + pin + stub + apart, width - depth];
  return { shift, edge, rebated, apart, stub, spacing };
}

/** The faces of extra views and the titles naming every view. */
export interface ExtraViews {
  readonly tails: ReadonlyArray<Face>;
  readonly pins: ReadonlyArray<Face>;
  /** Edges hidden behind an end, as open lines, to dash. */
  readonly hidden: ReadonlyArray<Face>;
  /** Faces that slope, as the views show them, to hatch. */
  readonly hatched: ReadonlyArray<Face>;
  readonly titles: ReadonlyArray<Note>;
}

/** A rectangle of the drawing from its u and v ranges. */
export function rectangle(u: readonly [number, number], v: readonly [number, number]): Face {
  return [
    [u[0], v[0]],
    [u[1], v[0]],
    [u[1], v[1]],
    [u[0], v[1]],
  ];
}

/** An outline in the tail board's face plane, as (y, z) points, as the main view draws it. */
export function faceOf(section: ReadonlyArray<Point2>): Face {
  return section.map(([y, z]) => [-y, z]);
}

function titled(shown: boolean, position: Point2, text: string): ReadonlyArray<Note> {
  return shown ? [{ position, text, anchor: "middle" }] : [];
}

/**
 * The views beside a joint's main view: the pin board's end, with the pins and any miters, where
 * those miters and a mitered half-blind joint's lap between the pins are hatched, since they
 * slope at 45°; each end of the corner, seen from above and from below, a mitered end showing the
 * 45° line through both boards, and a butt end the pin board across the corner, with any tails
 * hidden behind its end pin dashed; and a secret mitered joint's rebated ends, both boards drawn
 * apart, each with its outside lap mitered at 45°. Also the tail board's miters in the main view,
 * to hatch, and a title for every view.
 */
export function extraViews(
  design: SettledDesign,
  frame: JointFrame,
  sections: JointSections,
  placement: ViewPlacement,
): ExtraViews {
  const { shift, edge, stub, spacing } = placement;
  const pin = design.pinBoard.thickness;
  const tail = design.tailBoard.thickness;
  const width = design.width;
  const { joint } = design;
  const names = jointViewNames(joint);
  const hidden = names.includes("inside");
  const pinEnd = names.includes("pin_end");
  const end = (section: Section): Face => section.map(([y, z]): Point2 => [shift - y, z]);
  const sloped = frame.tailMiter ? sections.tails.map(end) : [];
  const endBands = pinEnd
    ? sections.miters.map((band) => rectangle([shift - pin, shift], band))
    : [];
  const depth = tail + stub;
  const { above, below, rebated } = cornerEnds(design, frame, placement, names.includes("rebated"));
  const main = [
    ...sections.miters.map((band) => rectangle([-pin, 0], band)),
    ...sections.bands.map(faceOf),
  ];
  const middle = edge - (pin + stub) / 2;
  const top = width + 2 * spacing;
  const reach = pin + CONFIG.reachRatio * width;
  return {
    tails: [above.tail, below.tail, ...rebated.map((view) => view.tail)],
    pins: [
      ...(pinEnd ? sections.pins.map(end) : []),
      ...sloped,
      ...endBands,
      above.pin,
      below.pin,
      ...rebated.map((view) => view.pin),
    ],
    hidden: [...above.hidden, ...below.hidden],
    hatched: [...main, ...sloped, ...endBands],
    titles: [
      {
        position: [-reach, top],
        text: hidden ? "Tail board, inside face" : "Tail board, outside face",
        anchor: "start",
      },
      ...titled(pinEnd, [shift - pin / 2, top], "Pin board, end"),
      { position: [middle, top], text: "Top end", anchor: "middle" },
      { position: [middle, -spacing], text: "Bottom end", anchor: "middle" },
      ...titled(
        rebated.length > 0,
        [
          placement.rebated[0] - (pin + stub + placement.apart) / 2,
          placement.rebated[1] + depth + spacing,
        ],
        "Rebated ends",
      ),
    ],
  };
}
