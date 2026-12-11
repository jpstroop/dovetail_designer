import { CONFIG } from "../config";
import type { SettledDesign } from "../design/design";
import { speciesColor } from "../boards/species";
import type { FittedJoint } from "../joint/fitJoint";
import type { JointSections } from "../joint/jointSections";
import { tailFlare } from "../joint/jointSections";
import type { Span } from "../layout/pinLayout";
import { edgesAt } from "../layout/pinLayout";
import type { InsetPolygon } from "./insetPolygon";
import { bevel } from "./bevel";
import { acrossY } from "./lift";
import { alongX } from "./lift";
import { alongZ } from "./lift";
import { pinSideWedge } from "./miterWedge";
import { tailSideWedge } from "./miterWedge";
import type { Point2 } from "./point";
import type { Point3 } from "./point";
import type { Quad } from "./point";
import { rectangle } from "./point";
import type { Prism } from "./solid";
import type { Solid } from "./solid";
import { prism } from "./solid";

/** One board of the corner: convex pieces that together make its shape, and its wood's color. */
export interface CornerBoard {
  readonly solids: ReadonlyArray<Solid>;
  readonly color: string;
}

/**
 * Both boards of the corner, assembled, in millimeters: the joint width runs along z, the tail
 * board's thickness along x from its outside face at x = 0, and the pin board's along y from its
 * outside face at y = 0. Each board runs past the joint by a length proportional to the width.
 */
export interface Corner {
  readonly tailBoard: CornerBoard;
  readonly pinBoard: CornerBoard;
  /** How far the tail board moves to take the joint apart. */
  readonly explode: Point3;
}

function acrossWidth(outline: ReadonlyArray<Point2>, [from, to]: Span): Prism {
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

interface LapBand {
  readonly low: number;
  readonly high: number;
  readonly under: boolean;
}

function lapPieces(
  { frame, layout, chamfer }: FittedJoint,
  tailThickness: number,
): ReadonlyArray<Solid> {
  const bands: Array<LapBand> = [];
  let below: number | undefined;
  for (const pin of layout.pins) {
    const [low, high] = edgesAt(pin, layout.inset);
    if (below !== undefined) {
      bands.push({ low: below, high: low, under: false });
    }
    bands.push({ low, high, under: true });
    below = high;
  }
  const last = bands.length - 1;
  return bands.flatMap(({ low, high, under }, index) => {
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

interface JointPieces {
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
      ...sections.bands.map((section) => tailSideWedge(section, lap, tail)),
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
      ...sections.bands.map((section) => pinSideWedge(section, lap, tail)),
    ],
  };
}

function bandMiters(
  miters: ReadonlyArray<Span>,
  corner: ReadonlyArray<Point2>,
): ReadonlyArray<Prism> {
  return miters.map((band) => acrossWidth(corner, band));
}

function jointPieces(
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
  const tailMiters = bandMiters(sections.miters, tailSide);
  if (frame.tailMiter) {
    return {
      tail: [...sections.tails.map((section) => tailSideWedge(section, 0, tail)), ...tailMiters],
      pin: [
        ...pinPieces(fitted, sections, tail),
        ...sections.tails.map((section) => pinSideWedge(section, 0, tail)),
        ...bandMiters(sections.miters, pinSide),
      ],
    };
  }
  return {
    tail: [...tailPieces(design, fitted, sections), ...tailMiters],
    pin: [
      ...pinPieces(fitted, sections, tail),
      ...(frame.lap > 0 ? lapPieces(fitted, tail) : []),
      ...bandMiters(sections.miters, pinSide),
    ],
  };
}

/** Builds both boards of a fitted joint as convex pieces, ready to draw in 3D. */
export function buildCorner(
  design: SettledDesign,
  fitted: FittedJoint,
  sections: JointSections,
): Corner {
  const tail = design.tailBoard.thickness;
  const pin = design.pinBoard.thickness;
  const width = design.width;
  const reach = CONFIG.extensionRatio * width;
  const joint = jointPieces(design, fitted, sections);
  return {
    tailBoard: {
      solids: [acrossWidth(rectangle([0, tail], [pin, pin + reach]), [0, width]), ...joint.tail],
      color: speciesColor(design.tailBoard.species),
    },
    pinBoard: {
      solids: [acrossWidth(rectangle([tail, tail + reach], [0, pin]), [0, width]), ...joint.pin],
      color: speciesColor(design.pinBoard.species),
    },
    explode: [-width * CONFIG.explodeRatio, 0, 0],
  };
}
