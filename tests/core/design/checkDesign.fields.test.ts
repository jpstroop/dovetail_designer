import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { checkFields } from "../../../src/core/design/checkDesign";
import type { Design } from "../../../src/core/design/design";
import type { Layout } from "../../../src/core/layout/layout";
import { inches } from "../../support/makeDesign";
import { problemOf } from "../../support/problemOf";
import { makeDesign } from "../../support/makeDesign";

function withLayout(layout: Layout): Design {
  return makeDesign({ layout });
}

describe("checkFields", () => {
  it("accepts a design whose fields are each in range", () => {
    expect(() => {
      checkFields(makeDesign());
    }).not.toThrow();
  });

  it.each<[string, Design, RegExp]>([
    ["no width", makeDesign({ width: 0 }), /^width: must be greater than zero$/],
    ["a width that isn't a number", { ...makeDesign(), width: Number.NaN }, /^width: must be/],
    ["a flat slope", { ...makeDesign(), slope: 0 }, /^slope: must be greater than zero$/],
    ["an endless slope", { ...makeDesign(), slope: Infinity }, /^slope: must be greater/],
    ["a negative proud", { ...makeDesign(), proud: -1 }, /^proud: must not be negative$/],
    ["a negative chamfer", { ...makeDesign(), chamfer: -1 }, /^chamfer: must not be negative$/],
    ["a board with no thickness", makeDesign({ tailThickness: 0 }), /^tail_board.thickness: must/],
    [
      "an unknown species",
      { ...makeDesign(), pinBoard: { species: "zebrawood" } },
      /^pin_board.species: unknown species "zebrawood"/,
    ],
    [
      "no lap",
      makeDesign({ joint: { type: "half_blind", lap: 0 } }),
      /^joint.lap: must be greater than zero$/,
    ],
    [
      "a mitered joint without miters",
      makeDesign({ joint: { type: "mitered" } }),
      /^joint: a mitered joint needs a top miter, a bottom miter or both$/,
    ],
    ["no top miter", makeDesign({ joint: { type: "mitered", top: 0 } }), /^joint.top: must/],
    [
      "no bottom miter",
      makeDesign({ joint: { type: "mitered", top: 1, bottom: 0 } }),
      /^joint.bottom: must/,
    ],
    [
      "no tails",
      withLayout({ type: "even", tails: 0 }),
      /^layout.tails: must be a whole number of at least 1$/,
    ],
    ["part of a tail", withLayout({ type: "even", tails: 1.5 }), /^layout.tails: must be a whole/],
    [
      "no end pins",
      withLayout({ type: "even", endPins: "custom", endPinWidth: 0 }),
      /^layout.end_pin_width: must/,
    ],
    ["no even pins", withLayout({ type: "even", pinWidth: 0 }), /^layout.pin_width: must/],
    ["no graduated pins", withLayout({ type: "graduated", pinWidth: 0 }), /^layout.pin_width/],
    ["a flat grading", withLayout({ type: "graduated", ratio: 0 }), /^layout.ratio: must be/],
    ["a negative seed", withLayout({ type: "random", seed: -1 }), /^layout.seed: must be a whole/],
    [
      "no narrowest pin",
      withLayout({ type: "random", samePins: false, pinWidthMin: 0 }),
      /^layout.pin_width_min/,
    ],
    [
      "no widest pin",
      withLayout({ type: "random", samePins: false, pinWidthMax: 0 }),
      /^layout.pin_width_max/,
    ],
    [
      "too much variation",
      withLayout({ type: "random", variation: 1 }),
      /^layout.variation: must be at least 0 and less than 1$/,
    ],
    ["negative variation", withLayout({ type: "random", variation: -0.1 }), /^layout.variation/],
    [
      "a single custom pin",
      withLayout({ type: "custom", pinWidths: [4] }),
      /^layout.pin_widths: needs at least 2 pins$/,
    ],
    [
      "a custom pin with no width",
      withLayout({ type: "custom", pinWidths: [4, 0] }),
      /^layout.pin_widths.1: must be greater than zero$/,
    ],
    [
      "the wrong number of weights",
      withLayout({ type: "custom", pinWidths: [4, 4], tailWeights: [1, 1] }),
      /^layout.tail_weights: needs exactly one fewer entry than pin_widths$/,
    ],
    [
      "too few weights for a half tail",
      {
        ...withLayout({ type: "custom", pinWidths: [4, 4, 4], tailWeights: [1, 1] }),
        joint: { type: "mitered", top: 10, miterStyle: "half_tail" },
      },
      /^layout.tail_weights: needs 3 entries, one for each tail: one fewer than pin_widths, plus one for the half tail$/,
    ],
    [
      "too few weights for two half tails",
      {
        ...withLayout({ type: "custom", pinWidths: [4, 4], tailWeights: [1, 1] }),
        joint: { type: "mitered", top: 10, bottom: 10, miterStyle: "half_tail" },
      },
      /^layout.tail_weights: needs 3 entries, one for each tail: one fewer than pin_widths, plus two for the half tails$/,
    ],
    [
      "no secret mitered lap",
      makeDesign({ joint: { type: "secret_mitered", lap: -1 } }),
      /^joint.lap: must be greater than zero$/,
    ],
    [
      "no secret mitered edge to first pin",
      makeDesign({ joint: { type: "secret_mitered", lap: 4, edge: 0 } }),
      /^joint.edge: must be greater than zero$/,
    ],
    [
      "a secret mitered joint with another layout",
      { ...withLayout({ type: "graduated" }), joint: { type: "secret_mitered", lap: 4 } },
      /^layout.type: a secret mitered joint uses the even layout$/,
    ],
    [
      "a weightless tail",
      withLayout({ type: "custom", pinWidths: [4, 4, 4], tailWeights: [1, 0] }),
      /^layout.tail_weights.1: must be greater than zero$/,
    ],
  ])("rejects %s", (_, design, message) => {
    expect(
      problemOf(() => {
        checkFields(design);
      }),
    ).toMatch(message);
  });

  it("accepts every kind of layout in range", () => {
    const layouts: ReadonlyArray<Layout> = [
      { type: "graduated", tails: 3, pinWidth: 9, ratio: 1.5, endPins: "full" },
      { type: "even", endPins: "custom", endPinWidth: 6 },
      { type: "random", samePins: false, seed: 3, pinWidthMin: 4, pinWidthMax: 9, variation: 0 },
      { type: "custom", pinWidths: [4, 8, 4] },
      { type: "custom", pinWidths: [4, 8, 4], tailWeights: [1, 2] },
    ];
    for (const layout of layouts) {
      expect(() => {
        checkFields(withLayout(layout));
      }).not.toThrow();
    }
  });

  it("leaves what can be worked out to evaluation", () => {
    expect(() => {
      checkFields({ ...makeDesign({ width: 2000 }), slope: 1e-9 });
      checkFields(withLayout({ type: "even", tails: 4294967296 }));
    }).not.toThrow();
  });

  it("leaves the rules between fields alone", () => {
    expect(() => {
      checkFields(makeDesign({ joint: { type: "half_blind", lap: inches(1) } }));
    }).not.toThrow();
  });
});
