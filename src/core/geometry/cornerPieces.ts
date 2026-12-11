import type { SettledDesign } from "../design/design";
import type { FittedJoint } from "../joint/fitJoint";
import type { JointSections } from "../joint/jointSections";
import { tailFlare } from "../joint/jointSections";
import { edgesAt } from "../layout/pinLayout";
import type { InsetPolygon } from "./insetPolygon";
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

function proudPiece(
  section: Quad,
  face: InsetPolygon,
  from: number,
  to: number,
  chamfer: number,
): ReadonlyArray<Solid> {
  if (chamfer <= 0) {
    return [acrossTailBoard(section, from, to)];
  }
  return [
    bevel(face, section, alongX, from, from + chamfer),
    acrossTailBoard(section, from + chamfer, to),
  ];
}

function insetAll(quad: Quad, inset: number): InsetPolygon {
  return [
    [quad[0], inset],
    [quad[1], inset],
    [quad[2], inset],
    [quad[3], inset],
  ];
}

interface LapSpan {
  readonly low: number;
  readonly high: number;
  readonly under: boolean;
}

function lapPieces(
  { frame, layout, chamfer }: FittedJoint,
  tailThickness: number,
): ReadonlyArray<Solid> {
  const spans: Array<LapSpan> = [];
  let below: number | undefined;
  for (const pin of layout.pins) {
    const [low, high] = edgesAt(pin, layout.inset);
    if (below !== undefined) {
      spans.push({ low: below, high: low, under: false });
    }
    spans.push({ low, high, under: true });
    below = high;
  }
  const last = spans.length - 1;
  return spans.flatMap(({ low, high, under }, index) => {
    const section = rectangle([0, frame.lap], [low, high]);
    const face: InsetPolygon = [
      [section[0], index === 0 ? chamfer : 0],
      [section[1], under ? 0 : chamfer],
      [section[2], index === last ? chamfer : 0],
      [section[3], chamfer],
    ];
    return proudPiece(section, face, -frame.pinProud, tailThickness, chamfer);
  });
}

function tailPieces(
  design: SettledDesign,
  fitted: FittedJoint,
  sections: JointSections,
): ReadonlyArray<Solid> {
  const { frame, layout, chamfer } = fitted;
  const thickness = design.tailBoard.thickness;
  if (frame.tailProud <= 0 || chamfer <= 0) {
    return sections.tails.map((section) => acrossTailBoard(section, 0, thickness));
  }
  const baseline = design.pinBoard.thickness;
  const end = frame.tailStart - frame.tailProud;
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
    return [
      bevel(insetAll(endFace, chamfer), baseFace, acrossY, end, depth),
      acrossTailBoard(body, 0, thickness),
    ];
  });
}

function pinPieces(
  { frame, chamfer }: FittedJoint,
  sections: JointSections,
  tailThickness: number,
): ReadonlyArray<Solid> {
  const narrowInset = frame.lap > 0 ? 0 : chamfer;
  return sections.pins.flatMap((section) =>
    proudPiece(
      section,
      [
        [section[0], chamfer],
        [section[1], chamfer],
        [section[2], narrowInset],
        [section[3], chamfer],
      ],
      -frame.pinProud,
      tailThickness,
      chamfer,
    ),
  );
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
      ...(frame.lap > 0 ? lapPieces(fitted, tail) : []),
      ...miterPrisms(sections.miters, pinSide),
    ],
  };
}
