import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import type { Chain } from "../../../src/core/drawing/dimensionChain";
import type { ChainSpec } from "../../../src/core/drawing/dimensionChain";
import type { Span } from "../../../src/core/geometry/point";
import { chain } from "../../../src/core/drawing/dimensionChain";
import { chainDepth } from "../../../src/core/drawing/dimensionChain";
import { textWidth } from "../../../src/core/drawing/dimensionChain";
import { TYPICAL } from "../../../src/core/drawing/dimensionChain";

const FONT = 2;
const SPACING = FONT * CONFIG.dimensions.columnSpacing;
const SIZES = CONFIG.dimensions;

function spec(edges: ReadonlyArray<number>, options: Partial<ChainSpec> = {}): ChainSpec {
  return {
    edges,
    place: (v) => [0, v],
    first: SPACING,
    step: SPACING,
    fontSize: FONT,
    format: (low, high) => `${high - low}`,
    pieces: undefined,
    ...options,
  };
}

function pieces(span: Span, inner: Span): Pick<ChainSpec, "pieces"> {
  return { pieces: { span, inner } };
}

function noteHeights(result: Chain): ReadonlyArray<readonly [string, number]> {
  return result.leaders.map(({ note }) => [note.text, note.position[1]]);
}

describe("chain", () => {
  it("labels each segment that has room inline, and moves the rest beside a second column", () => {
    const result = chain(spec([0, 20, 21, 41]));
    expect(result.dimensions.map(({ label, offset }) => [label, offset])).toEqual([
      ["20", SPACING],
      ["", 2 * SPACING],
      ["20", SPACING],
    ]);
    expect(result.labels).toEqual([
      {
        position: [2 * SPACING + FONT * SIZES.outsideGap, 20.5],
        text: "1",
        anchor: "start",
      },
    ]);
    expect(result.leaders).toEqual([]);
  });

  it(`writes a size several pins or tails share once, followed by ${TYPICAL}`, () => {
    const result = chain(spec([0, 20, 21, 41, 42, 62], pieces([0, 62], [20, 42])));
    expect(result.dimensions.map(({ label }) => label)).toEqual(["20 typ.", "", "", "", ""]);
    expect(result.labels.map(({ text, position }) => [text, position[1]])).toEqual([
      ["1 typ.", 41.5],
    ]);
    const single = chain(spec([0, 20, 30], pieces([0, 30], [0, 30])));
    expect(single.dimensions.map(({ label }) => label)).toEqual(["20", "10"]);
  });

  it("keeps the last size across the drawing in the first column, past the end, when crowded", () => {
    const across = (edges: ReadonlyArray<number>): Chain =>
      chain(spec(edges, { place: (u) => [u, 0] }));
    const crowded = across([0, 3, 4]);
    expect(crowded.dimensions.map(({ offset }) => offset)).toEqual([2 * SPACING, SPACING]);
    expect(crowded.labels).toEqual([
      { position: [1.5, -2 * SPACING - FONT * SIZES.outsideGap], text: "3", anchor: "middle" },
      { position: [4 + FONT * SIZES.outsideGap, -SPACING], text: "1", anchor: "start" },
    ]);
    const apart = across([0, 3, 13, 14]);
    expect(apart.labels.map(({ text, position }) => [text, position[0]])).toEqual([
      ["3", 1.5],
      ["1", 13.5],
    ]);
    const alone = across([0, 10, 11]);
    expect(alone.labels.map(({ text, position }) => [text, position[0]])).toEqual([["1", 10.5]]);
    const upright = chain(spec([0, 3, 4]));
    expect(upright.dimensions.map(({ offset }) => offset)).toEqual([2 * SPACING, 2 * SPACING]);
  });

  it("writes each miter's size, apart from the pins' and tails' it matches", () => {
    const result = chain(spec([0, 1, 2, 22, 23, 43, 44, 45], pieces([1, 44], [2, 43])));
    expect(result.dimensions.map(({ label }) => label)).toEqual([
      "",
      "",
      "20 typ.",
      "",
      "",
      "",
      "",
    ]);
    expect(result.labels.map(({ text, position }) => [text, position[1]])).toEqual([
      ["1 typ.", 22.5],
    ]);
    const rise = FONT * SIZES.leaderRise;
    expect(noteHeights(result)).toEqual([
      ["1", 2 + rise],
      ["1", 43 - rise],
    ]);
  });
});

describe("chainDepth", () => {
  it("reaches the first column, or past the widest label beside or on a leader", () => {
    expect(chainDepth({ labels: [], leaders: [] }, SPACING, FONT)).toBe(SPACING);
    const beside = chain(spec([0, 20, 21, 41]));
    expect(chainDepth(beside, SPACING, FONT)).toBeCloseTo(
      2 * SPACING + FONT * SIZES.outsideGap + textWidth("1", FONT),
      9,
    );
    const led = chain(spec([0, 1, 21], pieces([0, 21], [1, 21])));
    expect(chainDepth(led, SPACING, FONT)).toBeCloseTo(
      2 * SPACING +
        FONT * (SIZES.leaderRun + SIZES.leaderSlant + CONFIG.figure.padRatio) +
        textWidth("1", FONT),
      9,
    );
  });
});

describe("textWidth", () => {
  it("allows each character a share of the font size", () => {
    expect(textWidth("1⁄2″", 10)).toBeCloseTo(4 * 10 * CONFIG.dimensions.glyphWidth, 9);
    expect(textWidth("", 10)).toBe(0);
  });
});
