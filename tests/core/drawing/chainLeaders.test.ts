import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import type { Leader } from "../../../src/core/drawing/chainLeaders";
import type { ChainPieces } from "../../../src/core/drawing/chainSegment";
import type { Placed } from "../../../src/core/drawing/chainSegment";
import { leaderReach } from "../../../src/core/drawing/chainLeaders";
import { leadersOf } from "../../../src/core/drawing/chainLeaders";
import { segmentsOf } from "../../../src/core/drawing/chainSegment";

const FONT = 2;
const SIZES = CONFIG.dimensions;
const OFFSET = 2 * FONT * SIZES.columnSpacing;
const RISE = FONT * SIZES.leaderRise;
const STEP = FONT * SIZES.leaderStep;
const OUT = OFFSET + FONT * (SIZES.leaderRun + SIZES.leaderSlant);
const INLINE = 12;

function placed(
  edges: ReadonlyArray<number>,
  labels: ReadonlyArray<string> = [],
): ReadonlyArray<Placed> {
  return segmentsOf(
    edges,
    (v) => [0, v],
    (low, high) => `${high - low}`,
  ).map((segment, index) => ({
    segment,
    label: labels[index] ?? segment.size,
    inline: segment.length >= INLINE,
  }));
}

function leaders(
  members: ReadonlyArray<Placed>,
  pieces: ChainPieces | undefined,
): ReadonlyArray<Leader> {
  const led = leadersOf(members, pieces, OFFSET, FONT);
  return members.flatMap((member) => {
    const leader = led.get(member);
    return leader === undefined ? [] : [leader];
  });
}

function noteHeights(led: ReadonlyArray<Leader>): ReadonlyArray<readonly [string, number]> {
  return led.map(({ note }) => [note.text, note.position[1]]);
}

describe("leadersOf", () => {
  it("sets an end pin's size taller than the pin on a leader, inward past the pin", () => {
    const members = placed([0, 1, 21, 22.5, 43.5, 45.25]);
    const result = leaders(members, { span: [0, 45.25], inner: [1, 43.5] });
    expect(result.map(({ note }) => note.text)).toEqual(["1", "1.75"]);
    const [bottom, top] = result;
    expect(bottom?.line).toEqual([
      [OFFSET, 0.5],
      [OFFSET + FONT * SIZES.leaderRun, 0.5],
      [OUT, 1 + RISE],
    ]);
    expect(top?.line.at(-1)).toEqual([OUT, 43.5 - RISE]);
    expect(top?.note).toEqual({
      position: [OUT + FONT * CONFIG.figure.padRatio, 43.5 - RISE],
      text: "1.75",
      anchor: "start",
    });
  });

  it("leaves the sizes beside the chain when no end pin's is taller than the pin", () => {
    expect(leaders(placed([0, 3, 23]), { span: [0, 23], inner: [3, 3] })).toEqual([]);
    expect(leaders(placed([0, 1, 21]), { span: [0, 21], inner: [0, 21] })).toEqual([]);
    expect(leaders(placed([0, 1, 21]), undefined)).toEqual([]);
  });

  it("stacks the sizes past an end pin in order, taking in the next ones they would crowd", () => {
    const result = leaders(placed([0, 1, 4, 6, 26, 27.5]), { span: [0, 27.5], inner: [1, 26] });
    expect(noteHeights(result)).toEqual([
      ["1", 1 + RISE],
      ["3", 1 + RISE + STEP],
      ["2", 1 + RISE + 2 * STEP],
      ["1.5", 26 - RISE],
    ]);
  });

  it("stacks the sizes past an end pin another size stands for when the nearest two crowd", () => {
    const members = placed([0, 1, 2, 2.5, 4, 24], ["", "1", "", "1.5", "20"]);
    const result = leaders(members, { span: [0, 24], inner: [1, 24] });
    expect(noteHeights(result)).toEqual([
      ["1", 1 + RISE],
      ["1.5", 1 + RISE + STEP],
    ]);
  });

  it("leaves two sizes beside the chain that sit closer than they are tall but clear apart", () => {
    const apart = 0.98 * FONT;
    const end = 2 * (1.5 + apart) - 2.5;
    const members = placed([0, 1, 2, 2.5, end, end + 20], ["", "1", "", "1.5", "20"]);
    expect(leaders(members, { span: [0, end + 20], inner: [1, end + 20] })).toEqual([]);
  });

  it("leaves the sizes beside the chain past an end pin another stands for when none crowd", () => {
    const members = placed([0, 1, 2, 2.5, 5, 25], ["", "1", "", "2.5", "20"]);
    expect(leaders(members, { span: [0, 25], inner: [1, 25] })).toEqual([]);
  });

  it("stacks the sizes from an end pin through a crowded pair further in on its half", () => {
    const members = placed([0, 3, 7, 8, 9, 40, 43]);
    const result = noteHeights(leaders(members, { span: [0, 43], inner: [3, 40] }));
    expect(result.map(([text]) => text)).toEqual(["3", "4", "1", "1"]);
    result.forEach(([, height], stacked) => {
      expect(height).toBeCloseTo(3 + RISE + stacked * STEP, 9);
    });
  });

  it("leaves a crowded pair to the end pin on the half of the board it starts on", () => {
    const members = placed([0, 3, 33, 34, 35, 39, 42]);
    const result = noteHeights(leaders(members, { span: [0, 42], inner: [3, 39] }));
    expect(result.map(([text]) => text)).toEqual(["1", "1", "4", "3"]);
    result.forEach(([, height], index) => {
      expect(height).toBeCloseTo(39 - RISE - (3 - index) * STEP, 9);
    });
  });

  it("stops the stack at the first size it would not crowd", () => {
    const result = leaders(placed([0, 1, 11, 31]), { span: [0, 31], inner: [1, 31] });
    expect(noteHeights(result)).toEqual([["1", 1 + RISE]]);
  });

  it("leads no size that another stands for", () => {
    const members = placed([0, 1, 4, 24, 25], ["1", "", "20", "1"]);
    const result = leaders(members, { span: [0, 25], inner: [1, 24] });
    expect(noteHeights(result)).toEqual([
      ["1", 1 + RISE],
      ["1", 24 - RISE],
    ]);
  });
});

describe("leaderReach", () => {
  it("reaches past the run, the slant and the padding before the size", () => {
    expect(leaderReach(FONT)).toBeCloseTo(
      FONT * (SIZES.leaderRun + SIZES.leaderSlant + CONFIG.figure.padRatio),
      9,
    );
  });
});
