import type { SettledDesign } from "../design/design";
import type { FittedJoint } from "../joint/fitJoint";
import type { JointSections } from "../joint/jointSections";
import { tailFlare } from "../joint/jointSections";
import { edgesAt } from "../layout/pinLayout";
import { bevel } from "./bevel";
import { acrossY } from "./lift";
import { alongX } from "./lift";
import { alongZ } from "./lift";
import { pinSideWedge } from "./miterWedge";
import { tailSideWedge } from "./miterWedge";
import type { Point2 } from "./point";
import type { Quad } from "./point";
import type { Span } from "./point";
import { rectangle } from "./point";
import type { Prism } from "./solid";
import type { Solid } from "./solid";
import { prism } from "./solid";

/** A prism of an outline in the pin board's plane, swept along the width over `span`. */
export function acrossWidth(outline: ReadonlyArray<Point2>, [from, to]: Span): Prism {
  return prism(
    outline.map((point) => alongZ(point, from)),
    [0, 0, to - from],
  );
}

function acrossTailBoard(section: Quad, from: number, to: number): Prism {
  return prism(
    section.map((point) => alongX(point, from)),
    [to - from, 0, 0],
  );
}

function tailPieces(
  design: SettledDesign,
  fitted: FittedJoint,
  sections: JointSections,
): ReadonlyArray<Solid> {
  const { frame, layout, chamfer } = fitted;
  const thickness = design.tailBoard.thickness;
  if (chamfer <= 0) {
    return sections.tails.map((section) => acrossTailBoard(section, 0, thickness));
  }
  const baseline = design.pinBoard.thickness;
  const end = frame.tailStart - frame.proud;
  const depth = end + chamfer;
  const flare = tailFlare(design, frame, layout, end);
  const flareAtDepth = tailFlare(design, frame, layout, depth);
  return layout.tails.flatMap((tail): ReadonlyArray<Solid> => {
    const [endLow, endHigh] = edgesAt(tail, -flare);
    const [low, high] = edgesAt(tail, -flareAtDepth);
    const body: Quad = [
      [baseline, tail.low],
      [baseline, tail.high],
      [depth, high],
      [depth, low],
    ];
    const endFace = rectangle([0, thickness], [endLow, endHigh]);
    const baseFace = rectangle([0, thickness], [low, high]);
    return [bevel(endFace, baseFace, acrossY, end, chamfer), acrossTailBoard(body, 0, thickness)];
  });
}

function pinPieces(
  { frame, chamfer }: FittedJoint,
  sections: JointSections,
  tailThickness: number,
): ReadonlyArray<Solid> {
  const end = -frame.proud;
  if (chamfer <= 0) {
    return sections.pins.map((section) => acrossTailBoard(section, end, tailThickness));
  }
  return sections.pins.flatMap((section) => [
    bevel(section, section, alongX, end, chamfer),
    acrossTailBoard(section, end + chamfer, tailThickness),
  ]);
}

/** The convex pieces of each board at the joint, past where the boards run on. */
export interface JointPieces {
  readonly tail: ReadonlyArray<Solid>;
  readonly pin: ReadonlyArray<Solid>;
}

interface HiddenSizes {
  readonly lap: number;
  readonly tail: number;
  readonly pin: number;
  readonly width: number;
}

function hiddenPieces(
  sections: JointSections,
  { lap, tail, pin, width }: HiddenSizes,
): JointPieces {
  const across = (section: Quad): Prism => acrossTailBoard(section, lap, tail);
  return {
    tail: [
      acrossWidth(
        [
          [0, 0],
          [0, pin],
          [lap, pin],
          [lap, lap],
        ],
        [0, width],
      ),
      ...sections.tails.map(across),
      ...sections.plainMiters.map((section) => tailSideWedge(section, lap, tail)),
    ],
    pin: [
      acrossWidth(
        [
          [0, 0],
          [tail, 0],
          [tail, lap],
          [lap, lap],
        ],
        [0, width],
      ),
      ...sections.pins.map(across),
      ...sections.plainMiters.map((section) => pinSideWedge(section, lap, tail)),
    ],
  };
}

function miterPrisms(
  miters: ReadonlyArray<Span>,
  corner: ReadonlyArray<Point2>,
): ReadonlyArray<Prism> {
  return miters.map((span) => acrossWidth(corner, span));
}

/**
 * The pieces of a fitted joint's boards at the corner: a secret mitered joint's laps and wedges;
 * an edge-mitered joint's tails split along the miter; or the tails, any chamfered proud ends,
 * the pins with any half-blind lap, and any miters at the edges.
 */
export function jointPieces(
  design: SettledDesign,
  fitted: FittedJoint,
  sections: JointSections,
): JointPieces {
  const { frame } = fitted;
  const { lap } = sections;
  const tail = design.tailBoard.thickness;
  const pin = design.pinBoard.thickness;
  const width = design.width;
  if (frame.tailLap > 0) {
    return hiddenPieces(sections, { lap: frame.tailLap, tail, pin, width });
  }
  const pinSide: ReadonlyArray<Point2> = [
    [0, 0],
    [tail, 0],
    [tail, pin],
  ];
  const tailSide: ReadonlyArray<Point2> = [
    [0, 0],
    [0, pin],
    [tail, pin],
  ];
  const tailMiters = miterPrisms(sections.miters, tailSide);
  if (frame.tailMiter) {
    return {
      tail: [...sections.tails.map((section) => tailSideWedge(section, 0, tail)), ...tailMiters],
      pin: [
        ...pinPieces(fitted, sections, tail),
        ...sections.tails.map((section) => pinSideWedge(section, 0, tail)),
        ...miterPrisms(sections.miters, pinSide),
      ],
    };
  }
  return {
    tail: [...tailPieces(design, fitted, sections), ...tailMiters],
    pin: [
      ...pinPieces(fitted, sections, tail),
      ...(lap === undefined ? [] : [acrossTailBoard(lap, 0, tail)]),
      ...miterPrisms(sections.miters, pinSide),
    ],
  };
}
