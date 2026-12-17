import type { Point2 } from "./point";
import type { Span } from "./point";

/** A straight line between two points of a plane. */
export type Line = readonly [Point2, Point2];

/** An upright rectangle of a plane, as its lowest and highest corners. */
export type Room = readonly [Point2, Point2];

function shareWithin([from, to]: Line, [low, high]: Room, axis: 0 | 1): Span | undefined {
  const start = from[axis];
  const run = to[axis] - start;
  if (run === 0) {
    return start > low[axis] && start < high[axis] ? [0, 1] : undefined;
  }
  const a = (low[axis] - start) / run;
  const b = (high[axis] - start) / run;
  return [Math.min(a, b), Math.max(a, b)];
}

/** The parts of a line outside a room, in order: the whole line where it doesn't cross the room. */
export function lineOutside(line: Line, room: Room): ReadonlyArray<Line> {
  const across = shareWithin(line, room, 0);
  const up = shareWithin(line, room, 1);
  if (across === undefined || up === undefined) {
    return [line];
  }
  const enter = Math.max(0, across[0], up[0]);
  const leave = Math.min(1, across[1], up[1]);
  if (enter >= leave) {
    return [line];
  }
  const [from, to] = line;
  const at = (share: number): Point2 => [
    from[0] + (to[0] - from[0]) * share,
    from[1] + (to[1] - from[1]) * share,
  ];
  return [
    ...(enter > 0 ? [[from, at(enter)] as const] : []),
    ...(leave < 1 ? [[at(leave), to] as const] : []),
  ];
}
