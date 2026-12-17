import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import type { ChainSpec } from "../../../src/core/drawing/dimensionChain";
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
    typical: false,
    endLeaders: false,
    ...options,
  };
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

  it(`writes a size several segments share once, followed by ${TYPICAL}`, () => {
    const result = chain(spec([0, 20, 21, 41, 42, 62], { typical: true }));
    expect(result.dimensions.map(({ label }) => label)).toEqual(["20 typ.", "", "", "", ""]);
    expect(result.labels.map(({ text, position }) => [text, position[1]])).toEqual([
      ["1 typ.", 41.5],
    ]);
    const single = chain(spec([0, 20, 30], { typical: true }));
    expect(single.dimensions.map(({ label }) => label)).toEqual(["20", "10"]);
  });

  it("sets the size of an end segment shorter than the text is high on a leader, inward", () => {
    const result = chain(spec([0, 1, 21, 22, 42, 43], { endLeaders: true }));
    expect(result.leaders.map(({ note }) => note.text)).toEqual(["1", "1"]);
    expect(result.labels.map(({ position }) => position[1])).toEqual([21.5]);
    const [bottom, top] = result.leaders;
    const out = 2 * SPACING + FONT * (SIZES.leaderRun + SIZES.leaderSlant);
    expect(bottom?.line).toEqual([
      [2 * SPACING, 0.5],
      [2 * SPACING + FONT * SIZES.leaderRun, 0.5],
      [out, 1 + FONT * SIZES.leaderRise],
    ]);
    expect(top?.line.at(-1)).toEqual([out, 42 - FONT * SIZES.leaderRise]);
    expect(top?.note).toEqual({
      position: [out + FONT * CONFIG.figure.padRatio, 42 - FONT * SIZES.leaderRise],
      text: "1",
      anchor: "start",
    });
    const tall = chain(spec([0, 3, 23], { endLeaders: true }));
    expect(tall.leaders).toEqual([]);
    expect(tall.labels).toHaveLength(1);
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
    const led = chain(spec([0, 1, 21], { endLeaders: true }));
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
