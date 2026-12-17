import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Line } from "../../../src/core/geometry/lineOutside";
import type { Room } from "../../../src/core/geometry/lineOutside";
import { lineOutside } from "../../../src/core/geometry/lineOutside";

const ROOM: Room = [
  [2, 1],
  [6, 5],
];

function level(from: number, to: number, y = 3): Line {
  return [
    [from, y],
    [to, y],
  ];
}

describe("lineOutside", () => {
  it("breaks a line across the room, whichever way it runs", () => {
    expect(lineOutside(level(0, 10), ROOM)).toEqual([level(0, 2), level(6, 10)]);
    expect(lineOutside(level(10, 0), ROOM)).toEqual([level(10, 6), level(2, 0)]);
    const upright: Line = [
      [4, 0],
      [4, 8],
    ];
    expect(lineOutside(upright, ROOM)).toEqual([
      [
        [4, 0],
        [4, 1],
      ],
      [
        [4, 5],
        [4, 8],
      ],
    ]);
  });

  it("keeps only the part outside of a line ending in the room, and none of one within it", () => {
    expect(lineOutside(level(0, 4), ROOM)).toEqual([level(0, 2)]);
    expect(lineOutside(level(4, 10), ROOM)).toEqual([level(6, 10)]);
    expect(lineOutside(level(3, 5), ROOM)).toEqual([]);
  });

  it("leaves whole a line that misses the room or runs along its edge", () => {
    const slanted: Line = [
      [0, 4],
      [4, 8],
    ];
    const upright: Line = [
      [8, 0],
      [8, 8],
    ];
    const missing = [level(0, 1), level(7, 9), level(0, 10, 6), level(0, 10, 5), slanted, upright];
    for (const line of missing) {
      expect(lineOutside(line, ROOM)).toEqual([line]);
    }
  });
});
