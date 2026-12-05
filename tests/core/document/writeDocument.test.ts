import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { newDesign } from "../../../src/core/design/design";
import { parseDocument } from "../../../src/core/document/readDocument";
import { serializeDocument } from "../../../src/core/document/writeDocument";
import { writeDocument } from "../../../src/core/document/writeDocument";
import type { Layout } from "../../../src/core/layout/layout";

const EXAMPLE = `{
  "format": "dovetail-design",
  "version": 1,
  "units": "in",
  "width": "6",
  "slope": "1:7",
  "proud": "1/32",
  "chamfer": "1/64",
  "tail_board": {
    "thickness": "1/2",
    "species": "maple"
  },
  "pin_board": {
    "thickness": "3/4",
    "species": "walnut"
  },
  "joint": {
    "type": "half_blind",
    "lap": "3/16"
  },
  "layout": {
    "type": "even",
    "tails": 4,
    "pin_width": "1/2"
  }
}
`;

describe("serializeDocument", () => {
  it("writes a design as the document it was read from", () => {
    expect(serializeDocument(parseDocument(EXAMPLE))).toBe(EXAMPLE);
  });
});

describe("writeDocument", () => {
  it("writes the header, the units, the width and the joint and layout types", () => {
    expect(writeDocument(newDesign(152.4, "in"))).toEqual({
      format: "dovetail-design",
      version: 1,
      units: "in",
      width: "6",
      joint: { type: "through" },
      layout: { type: "even" },
    });
  });

  it("writes millimeters as numbers", () => {
    const design: Design = { ...newDesign(140, "mm"), pinBoard: { thickness: 19.05 } };
    expect(writeDocument(design)).toMatchObject({
      units: "mm",
      width: 140,
      pin_board: { thickness: 19.05 },
    });
  });

  it("writes an inch length off the 64ths in millimeters", () => {
    expect(writeDocument({ ...newDesign(152.4, "in"), proud: 1 })).toMatchObject({ proud: "1mm" });
  });

  it("writes every joint", () => {
    const design = newDesign(152.4, "in");
    expect(writeDocument({ ...design, joint: { type: "mitered", top: 12.7 } })["joint"]).toEqual({
      type: "mitered",
      top: "1/2",
    });
  });

  it("writes half tails beside the miters, and leaves out the default half pins", () => {
    const design = newDesign(152.4, "in");
    const halfTail: Design = {
      ...design,
      joint: { type: "mitered", top: 12.7, bottom: 6.35, miterStyle: "half_tail" },
    };
    expect(writeDocument(halfTail)["joint"]).toEqual({
      type: "mitered",
      top: "1/2",
      bottom: "1/4",
      miter_style: "half_tail",
    });
    const halfPin: Design = {
      ...design,
      joint: { type: "mitered", top: 12.7, miterStyle: "half_pin" },
    };
    expect(writeDocument(halfPin)["joint"]).toEqual({ type: "mitered", top: "1/2" });
  });

  it("writes a mitered half-blind joint's style only when it isn't the default half tail", () => {
    const design = newDesign(152.4, "in");
    expect(writeDocument({ ...design, joint: { type: "mitered_half_blind" } })["joint"]).toEqual({
      type: "mitered_half_blind",
    });
    const halfTail: Design = {
      ...design,
      joint: { type: "mitered_half_blind", miterStyle: "half_tail" },
    };
    expect(writeDocument(halfTail)["joint"]).toEqual({ type: "mitered_half_blind" });
    const halfPin: Design = {
      ...design,
      joint: { type: "mitered_half_blind", miterStyle: "half_pin", bottom: 19.05 },
    };
    expect(writeDocument(halfPin)["joint"]).toEqual({
      type: "mitered_half_blind",
      bottom: "3/4",
      miter_style: "half_pin",
    });
  });

  it("reads back a mitered half-blind joint", () => {
    const design: Design = {
      ...newDesign(127, "in"),
      tailBoard: { thickness: 12.7 },
      joint: { type: "mitered_half_blind", miterStyle: "half_pin", top: 12.7, bottom: 6.35 },
      layout: { type: "london" },
    };
    expect(parseDocument(serializeDocument(design))).toEqual({
      ...design,
      slope: undefined,
      proud: undefined,
      chamfer: undefined,
      tailBoard: { thickness: 12.7, species: undefined },
      pinBoard: {},
      layout: {
        type: "london",
        tails: undefined,
        pinWidth: undefined,
        endPins: undefined,
        endPinWidth: undefined,
      },
    });
  });

  it("reads back half tails and their custom weights", () => {
    const design: Design = {
      ...newDesign(127, "in"),
      joint: { type: "mitered", top: 12.7, miterStyle: "half_tail" },
      layout: { type: "custom", pinWidths: [6.35, 12.7, 12.7], tailWeights: [1, 2, 0.5] },
    };
    expect(parseDocument(serializeDocument(design))).toEqual({
      ...design,
      slope: undefined,
      proud: undefined,
      chamfer: undefined,
      joint: { ...design.joint, bottom: undefined },
    });
  });

  it.each<[Layout, Readonly<Record<string, unknown>>]>([
    [
      { type: "london", tails: 3, pinWidth: 6.35, endPins: "half", endPinWidth: 3.175 },
      { type: "london", tails: 3, pin_width: "1/4", end_pins: "half", end_pin_width: "1/8" },
    ],
    [
      { type: "graduated", ratio: 1.5 },
      { type: "graduated", ratio: 1.5 },
    ],
    [
      { type: "random", seed: 3, pinWidthMin: 6.35, pinWidthMax: 12.7, variation: 0.2 },
      { type: "random", seed: 3, pin_width_min: "1/4", pin_width_max: "1/2", variation: 0.2 },
    ],
    [
      { type: "custom", pinWidths: [6.35, 12.7] },
      { type: "custom", pin_widths: ["1/4", "1/2"] },
    ],
    [
      { type: "custom", pinWidths: [6.35, 12.7, 6.35], tailWeights: [1, 2] },
      { type: "custom", pin_widths: ["1/4", "1/2", "1/4"], tail_weights: [1, 2] },
    ],
  ])("writes a %j layout", (layout, written) => {
    expect(writeDocument({ ...newDesign(152.4, "in"), layout })["layout"]).toEqual(written);
  });

  it("reads back what it writes", () => {
    const design: Design = {
      ...newDesign(150, "mm"),
      slope: 6.5,
      tailBoard: { species: "#3b5b7a" },
      layout: { type: "random", seed: 9, tails: 5 },
    };
    expect(parseDocument(serializeDocument(design))).toEqual({
      ...design,
      proud: undefined,
      chamfer: undefined,
      tailBoard: { thickness: undefined, species: "#3b5b7a" },
      pinBoard: {},
      layout: {
        type: "random",
        seed: 9,
        tails: 5,
        endPins: undefined,
        endPinWidth: undefined,
        pinWidthMin: undefined,
        pinWidthMax: undefined,
        variation: undefined,
      },
    });
  });
});
