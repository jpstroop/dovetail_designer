import { insetPolygon } from "./insetPolygon";
import type { Lift } from "./lift";
import type { Point2 } from "./point";
import type { Bevel } from "./solid";

/**
 * The chamfered end of a piece: the end face on the plane at `endAt`, its edges moved inward
 * by the chamfer's depth, joined vertex for vertex to `baseFace` on the plane that deep.
 */
export function bevel(
  endFace: ReadonlyArray<Point2>,
  baseFace: ReadonlyArray<Point2>,
  lift: Lift,
  endAt: number,
  chamfer: number,
): Bevel {
  return {
    kind: "bevel",
    end: insetPolygon(endFace, chamfer).map((point) => lift(point, endAt)),
    base: baseFace.map((point) => lift(point, endAt + chamfer)),
  };
}
