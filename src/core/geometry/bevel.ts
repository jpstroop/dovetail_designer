import type { InsetPolygon } from "./insetPolygon";
import { insetPolygon } from "./insetPolygon";
import type { Lift } from "./lift";
import type { Point2 } from "./point";
import type { Bevel } from "./solid";

/**
 * The chamfered end of a piece: the end face on the plane at `endAt`, its edges moved inward,
 * joined vertex for vertex to `baseFace` on the plane at `baseAt`, the chamfer's depth.
 */
export function bevel(
  endFace: InsetPolygon,
  baseFace: ReadonlyArray<Point2>,
  lift: Lift,
  endAt: number,
  baseAt: number,
): Bevel {
  return {
    kind: "bevel",
    end: insetPolygon(endFace).map((point) => lift(point, endAt)),
    base: baseFace.map((point) => lift(point, baseAt)),
  };
}
