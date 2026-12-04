import { CONFIG } from "../config";
import type { SettledDesign } from "../design/design";
import { speciesColor } from "../boards/species";
import type { FittedJoint } from "../joint/fitJoint";
import type { JointSections } from "../joint/jointSections";
import { tailFlare } from "../joint/jointSections";
import type { Span } from "../layout/pinLayout";
import { pinEdgesAt } from "../layout/pinLayout";
import type { InsetPolygon } from "./bevel";
import type { Lift } from "./bevel";
import { bevel } from "./bevel";
import type { Point3 } from "./point";
import type { Quad } from "./point";
import type { Prism } from "./solid";
import type { Solid } from "./solid";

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

const alongX: Lift = ([y, z], x) => [x, y, z];
const acrossY: Lift = ([x, z], y) => [x, y, z];

function box(x: Span, y: Span, z: Span): Prism {
  return {
    kind: "prism",
    outline: [
      [x[0], y[0], z[0]],
      [x[1], y[0], z[0]],
      [x[1], y[1], z[0]],
      [x[0], y[1], z[0]],
    ],
    extrusion: [0, 0, z[1] - z[0]],
  };
}

function acrossTailBoard(section: Quad, from: number, to: number): Prism {
  return {
    kind: "prism",
    outline: section.map((point) => alongX(point, from)),
    extrusion: [to - from, 0, 0],
  };
}

function proudPiece(
  section: Quad,
  face: InsetPolygon,
  from: number,
  to: number,
  chamfer: number,
): ReadonlyArray<Solid> {
  if (chamfer <= 0) return [acrossTailBoard(section, from, to)];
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
  const narrow = layout.pins.map((pin) => pinEdgesAt(pin, layout.inset));
  narrow.forEach(([low, high], index) => {
    const below = narrow[index - 1];
    if (below !== undefined) bands.push({ low: below[1], high: low, under: false });
    bands.push({ low, high, under: true });
  });
  const last = bands.length - 1;
  const lap = frame.lap;
  return bands.flatMap(({ low, high, under }, index) => {
    const section: Quad = [
      [0, low],
      [lap, low],
      [lap, high],
      [0, high],
    ];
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
  return layout.tails.flatMap(([low, high]): ReadonlyArray<Solid> => {
    const body: Quad = [
      [baseline, low],
      [baseline, high],
      [depth, high + flareAtDepth],
      [depth, low - flareAtDepth],
    ];
    const endFace: Quad = [
      [0, low - flare],
      [thickness, low - flare],
      [thickness, high + flare],
      [0, high + flare],
    ];
    const baseFace: Quad = [
      [0, low - flareAtDepth],
      [thickness, low - flareAtDepth],
      [thickness, high + flareAtDepth],
      [0, high + flareAtDepth],
    ];
    return [
      bevel(insetAll(endFace, chamfer), baseFace, acrossY, end, depth),
      acrossTailBoard(body, 0, thickness),
    ];
  });
}

/** Builds both boards of a fitted joint as convex pieces, ready to draw in 3D. */
export function buildCorner(
  design: SettledDesign,
  fitted: FittedJoint,
  sections: JointSections,
): Corner {
  const { frame, chamfer } = fitted;
  const tail = design.tailBoard.thickness;
  const pin = design.pinBoard.thickness;
  const width = design.width;
  const reach = CONFIG.extensionRatio * width;
  const narrowInset = frame.lap > 0 ? 0 : chamfer;
  const pins = sections.pins.flatMap((section) =>
    proudPiece(
      section,
      [
        [section[0], chamfer],
        [section[1], chamfer],
        [section[2], narrowInset],
        [section[3], chamfer],
      ],
      -frame.pinProud,
      tail,
      chamfer,
    ),
  );
  const pinMiters = sections.miters.map(([from, to]): Prism => ({
    kind: "prism",
    outline: [
      [0, 0, from],
      [tail, 0, from],
      [tail, pin, from],
    ],
    extrusion: [0, 0, to - from],
  }));
  const tailMiters = sections.miters.map(([from, to]): Prism => ({
    kind: "prism",
    outline: [
      [0, 0, from],
      [0, pin, from],
      [tail, pin, from],
    ],
    extrusion: [0, 0, to - from],
  }));
  return {
    tailBoard: {
      solids: [
        box([0, tail], [pin, pin + reach], [0, width]),
        ...tailPieces(design, fitted, sections),
        ...tailMiters,
      ],
      color: speciesColor(design.tailBoard.species),
    },
    pinBoard: {
      solids: [
        box([tail, tail + reach], [0, pin], [0, width]),
        ...pins,
        ...(frame.lap > 0 ? lapPieces(fitted, tail) : []),
        ...pinMiters,
      ],
      color: speciesColor(design.pinBoard.species),
    },
    explode: [-width * CONFIG.explodeRatio, 0, 0],
  };
}
