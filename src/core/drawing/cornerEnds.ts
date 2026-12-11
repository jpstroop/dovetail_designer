import type { SettledDesign } from "../design/design";
import type { Point2 } from "../geometry/point";
import type { Joint } from "../joint/joint";
import { edgeMitered } from "../joint/joint";
import type { JointFrame } from "../joint/jointFrame";
import type { Face } from "./jointViews";
import type { ViewPlacement } from "./jointViews";

type Place = (x: number, y: number) => Point2;

/**
 * How the boards meet at an edge of the corner: mitered through both; the pin board across the
 * corner with the tail board butting on it; or the same with the tails hidden behind the end pin
 * drawn, as they run to the pin board's lap or outside face.
 */
type Meeting = "miter" | "butt" | "pin";

/** Both boards as one end view draws them, and the edges hidden behind its end. */
export interface Boards {
  readonly tail: Face;
  readonly pin: Face;
  /** The edges hidden behind the end, as open lines. */
  readonly hidden: ReadonlyArray<Face>;
}

function meeting(joint: Joint, miter: number | undefined): Meeting {
  switch (joint.type) {
    case "secret_mitered":
      return "miter";
    case "mitered_half_blind":
      return miter === undefined ? "butt" : "miter";
    case "mitered":
    case "half_blind":
    case "through":
      return miter === undefined ? "pin" : "miter";
  }
}

interface EndSpec {
  readonly how: Meeting;
  readonly place: Place;
  readonly stub: number;
}

function endView(design: SettledDesign, frame: JointFrame, { how, place, stub }: EndSpec): Boards {
  const tail = design.tailBoard.thickness;
  const pin = design.pinBoard.thickness;
  const lapEdge: ReadonlyArray<Point2> = frame.tailStart > 0 ? [[0, frame.tailStart]] : [];
  const board = (points: ReadonlyArray<Point2>): Face => points.map(([x, y]) => place(x, y));
  const across: ReadonlyArray<Point2> = [
    [0, 0],
    [tail + stub, 0],
    [tail + stub, pin],
    [tail, pin],
  ];
  return how === "miter"
    ? {
        tail: board([
          [0, 0],
          [tail, pin],
          [tail, pin + stub],
          [0, pin + stub],
        ]),
        pin: board(across),
        hidden: [],
      }
    : {
        tail: board([
          [0, pin],
          [tail, pin],
          [tail, pin + stub],
          [0, pin + stub],
        ]),
        pin: board([
          [0, 0],
          [tail + stub, 0],
          [tail + stub, pin],
          [0, pin],
        ]),
        hidden: how === "pin" ? [board([...lapEdge, [tail, frame.tailStart], [tail, pin]])] : [],
      };
}

function rebatedEnds(
  design: SettledDesign,
  frame: JointFrame,
  { rebated, apart, stub }: ViewPlacement,
): Boards {
  const tail = design.tailBoard.thickness;
  const pin = design.pinBoard.thickness;
  const depth = tail + stub;
  const [right, bottom] = rebated;
  const { lap, tailLap } = frame;
  const tailBoard: ReadonlyArray<Point2> = [
    [0, 0],
    [tailLap, lap],
    [tail, lap],
    [tail, pin + stub],
    [0, pin + stub],
  ];
  const pinBoard: ReadonlyArray<Point2> = [
    [0, 0],
    [depth, 0],
    [depth, pin],
    [tailLap, pin],
    [tailLap, lap],
  ];
  return {
    tail: tailBoard.map(([x, y]): Point2 => [right - y - apart, bottom + x - apart]),
    pin: pinBoard.map(([x, y]): Point2 => [right - y, bottom + x]),
    hidden: [],
  };
}

/** The corner's end views: from above, from below, and any rebated ends drawn apart. */
export interface CornerEnds {
  readonly above: Boards;
  readonly below: Boards;
  readonly rebated: ReadonlyArray<Boards>;
}

/**
 * Each end of the corner, seen from above and from below in the column of end views: a mitered end
 * shows the 45° line through both boards, and any other end the pin board across the corner and
 * the tail board butting on it, with the tails behind the end pin dashed, but for a mitered
 * half-blind joint, whose tails meet the pin board in a miter. With `withRebated`, also both
 * boards' rebated ends, drawn apart, each with its outside lap mitered at 45°.
 */
export function cornerEnds(
  design: SettledDesign,
  frame: JointFrame,
  placement: ViewPlacement,
  withRebated: boolean,
): CornerEnds {
  const { joint, width } = design;
  const { edge, stub } = placement;
  const depth = design.tailBoard.thickness + stub;
  const [topMiter, bottomMiter] = edgeMitered(joint)
    ? [joint.top, joint.bottom]
    : [undefined, undefined];
  return {
    above: endView(design, frame, {
      how: meeting(joint, topMiter),
      place: (x, y) => [edge - y, width - depth + x],
      stub,
    }),
    below: endView(design, frame, {
      how: meeting(joint, bottomMiter),
      place: (x, y) => [edge - y, depth - x],
      stub,
    }),
    rebated: withRebated ? [rebatedEnds(design, frame, placement)] : [],
  };
}
