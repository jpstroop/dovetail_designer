import { CONFIG } from "../config";
import type { SettledDesign } from "../design/design";
import type { Point2 } from "../geometry/point";
import type { Joint } from "../joint/joint";
import { textWidth } from "./dimensionChain";

/**
 * One view of the layout drawing: the tail board's outside face, or its inside face for a joint
 * hidden on both faces, the pin board's end, both boards' rebated ends drawn apart, or the
 * top or bottom end of the corner.
 */
export type ViewName = "face" | "inside" | "pin_end" | "rebated" | "top_end" | "bottom_end";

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

/** Where the views beside the main one sit, in the drawing's millimeters. */
export interface ViewPlacement {
  /** Where the pin board's end view has its outside face, along u; 0 without that view. */
  readonly shift: number;
  /** Where the end views have the pin board's outside face, along u. */
  readonly edge: number;
  /**
   * How far above the top of the width the top end reaches, to stay clear of the bottom end; 0
   * where the width has room for both.
   */
  readonly raised: number;
  /** Where the rebated ends put the pin board's outside face (u) and the tail board's (v). */
  readonly rebated: Point2;
  /** How far the rebated ends draw the tail board from the pin board, along both axes. */
  readonly apart: number;
  /** How far each board runs past the corner in the end views. */
  readonly stub: number;
  /** The spacing of the dimension columns, which sets the room left for titles. */
  readonly spacing: number;
}

/** The title over the pin board's end view. */
export const PIN_END_TITLE = "Pin board, end";

/**
 * How far right of the pin board's outside face to count the main view's marks as reaching, so
 * that the pin board's end view, as `pinEndShift` puts it, keeps its title clear of sizes reaching
 * `reach` right of the face beside it; 0 where the title has room.
 */
export function titleClear(design: SettledDesign, reach: number, fontSize: number): number {
  const spacing = fontSize * CONFIG.dimensions.columnSpacing;
  return Math.max(
    0,
    reach +
      fontSize * CONFIG.dimensions.outsideGap +
      textWidth(PIN_END_TITLE, fontSize) / 2 -
      CONFIG.views.pinEndSpacings * spacing -
      design.pinBoard.thickness / 2,
  );
}

/**
 * Where the pin board's end view has its outside face, along u, clear of whatever the main view
 * marks up to `clear` right of the pin board's outside face; 0 for a joint without that view.
 */
export function pinEndShift(design: SettledDesign, clear: number, fontSize: number): number {
  if (!jointViewNames(design.joint).includes("pin_end")) {
    return 0;
  }
  const spacing = fontSize * CONFIG.dimensions.columnSpacing;
  return clear + CONFIG.views.pinEndSpacings * spacing + design.pinBoard.thickness;
}

/**
 * Where a design's extra views sit, or undefined when its drawing has only the main view: any pin
 * board's end to the right of the main view, as `pinEndShift` puts it; to the right of that, clear
 * of its dimensions and of any reaching `marked` along u, a column with the top end at the top
 * and the bottom end at the bottom, the top end raised where boards this thick would leave less
 * than `CONFIG.views.endSpacings` between them; and any rebated ends, in the middle of the column
 * when there is room, or right of it. The room between the views suits text `fontSize` high.
 */
export function viewPlacement(
  design: SettledDesign,
  clear: number,
  marked: number,
  fontSize: number,
): ViewPlacement | undefined {
  const names = jointViewNames(design.joint);
  if (names.length === 1) {
    return undefined;
  }
  const views = CONFIG.views;
  const spacing = fontSize * CONFIG.dimensions.columnSpacing;
  const pin = design.pinBoard.thickness;
  const tail = design.tailBoard.thickness;
  const width = design.width;
  const stub = pin * views.stubRatio;
  const shift = pinEndShift(design, clear, fontSize);
  const column = Math.max(
    shift + views.columnSpacings * spacing,
    marked + views.dimensionsSpacings * spacing,
  );
  const edge = column + pin + stub;
  const apart = Math.max(pin, tail) * views.apartRatio + stub;
  const depth = tail + stub;
  const raised = Math.max(0, 2 * depth + views.endSpacings * spacing - width);
  const rebated: Point2 =
    width - 2 * depth >= depth + apart + views.rebatedSpacings * 2 * spacing
      ? [edge + apart, (width - spacing - depth + apart) / 2]
      : [edge + views.rebatedSpacings * spacing + pin + stub + apart, width - depth];
  return { shift, edge, raised, rebated, apart, stub, spacing };
}
