import type { Room } from "../../src/core/geometry/lineOutside";
import type { Point2 } from "../../src/core/geometry/point";
import { extent } from "../../src/core/drawing/figureBounds";
import type { LayoutFigure } from "../../src/core/drawing/layoutFigure";
import type { Label } from "../../src/core/drawing/marks";
import { labelCorners } from "../../src/core/drawing/marks";

const END_TITLES: ReadonlyArray<string> = ["Top end", "Bottom end"];

const ROUNDING = 0.001;

interface Part {
  readonly name: string;
  readonly room: Room;
}

function drawnPoints(path: string): ReadonlyArray<Point2> {
  return [...path.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map(([, x, y]): Point2 => [
    Number(x),
    Number(y),
  ]);
}

function view(name: string, paths: ReadonlyArray<string>): Part {
  return { name: `${name} view`, room: extent(paths.flatMap(drawnPoints), -ROUNDING) };
}

function overlap([low, high]: Room, [otherLow, otherHigh]: Room): boolean {
  return (
    low[0] < otherHigh[0] && otherLow[0] < high[0] && low[1] < otherHigh[1] && otherLow[1] < high[1]
  );
}

/**
 * Each overlap of a figure's top end or bottom end, or of either one's title, with the other, with
 * any other view or with any title or label, as the two names.
 */
export function endViewOverlaps(figure: LayoutFigure): ReadonlyArray<string> {
  const { tails, pins, dotted, titles, marks, lapLabels, fontSize } = figure;
  const last = figure.views.includes("rebated") ? 3 : 2;
  const endTails = tails.slice(-last);
  const endPins = pins.slice(-last);
  const label = (item: Label): Part => ({
    name: item.text,
    room: extent(labelCorners(item, fontSize), -ROUNDING),
  });
  const ends = [
    ...END_TITLES.map((name, at) =>
      view(
        name,
        [endTails, endPins].flatMap((faces) => faces.slice(at, at + 1)),
      ),
    ),
    ...titles.filter(({ text }) => END_TITLES.includes(text)).map(label),
  ];
  const others = [
    ...[...tails.slice(0, -last), ...pins.slice(0, -last), ...dotted].map((path) =>
      view("Other", [path]),
    ),
    ...[...endTails.slice(2), ...endPins.slice(2)].map((path) => view("Rebated", [path])),
    ...titles.filter(({ text }) => !END_TITLES.includes(text)).map(label),
    ...[...marks.labels, ...lapLabels].map(label),
  ];
  return ends.flatMap((end, at) =>
    [...ends.slice(at + 1), ...others]
      .filter(({ room }) => overlap(end.room, room))
      .map(({ name }) => `${end.name} and ${name}`),
  );
}
