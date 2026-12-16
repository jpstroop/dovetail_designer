import type { SettledDesign } from "../design/design";
import type { Face } from "../geometry/face";
import { faceOf } from "../geometry/face";
import type { Point2 } from "../geometry/point";
import { rectangle } from "../geometry/point";
import type { JointFrame } from "../joint/jointFrame";
import type { JointSections } from "../joint/jointSections";
import type { Section } from "../joint/jointSections";
import { cornerEnds } from "./cornerEnds";
import type { Note } from "./note";
import type { ViewPlacement } from "./viewPlacement";
import { jointViewNames } from "./viewPlacement";

/** The faces of extra views and the titles naming every view. */
export interface ExtraViews {
  readonly tails: ReadonlyArray<Face>;
  readonly pins: ReadonlyArray<Face>;
  /** Edges hidden behind an end, as open lines, to dash. */
  readonly hidden: ReadonlyArray<Face>;
  /** Faces that slope, as the views show them, to hatch. */
  readonly hatched: ReadonlyArray<Face>;
  readonly titles: ReadonlyArray<Note>;
  /** Every corner of each view, a list for each. */
  readonly corners: ReadonlyArray<Face>;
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
 * to hatch, and a title for every view, the main view's starting at its left edge, `left`.
 */
export function extraViews(
  design: SettledDesign,
  frame: JointFrame,
  sections: JointSections,
  placement: ViewPlacement,
  left: number,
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
  const endMiters = pinEnd
    ? sections.miters.map((miter) => rectangle([shift - pin, shift], miter))
    : [];
  const depth = tail + stub;
  const { above, below, rebated } = cornerEnds(design, frame, placement, names.includes("rebated"));
  const main = [
    ...sections.miters.map((miter) => rectangle([-pin, 0], miter)),
    ...sections.plainMiters.map(faceOf),
  ];
  const middle = edge - (pin + stub) / 2;
  const top = width + 2 * spacing;
  const pinFaces = [...(pinEnd ? sections.pins.map(end) : []), ...sloped, ...endMiters];
  return {
    tails: [above.tail, below.tail, ...rebated.map((view) => view.tail)],
    pins: [...pinFaces, above.pin, below.pin, ...rebated.map((view) => view.pin)],
    corners: [
      ...(pinEnd ? [pinFaces.flat()] : []),
      ...[above, below, ...rebated].map((view) => [...view.tail, ...view.pin]),
    ],
    hidden: [...above.hidden, ...below.hidden],
    hatched: [...main, ...sloped, ...endMiters],
    titles: [
      {
        position: [left, top],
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
