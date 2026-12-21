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
  "$schema": "https://jopast.io/dtaw/schemas/dovetail-design.schema.json",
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
  it("writes a design as the document it was read from, naming its schema first", () => {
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

  it("writes a mitered half-blind joint as its type alone, or with its ends", () => {
    const design = newDesign(152.4, "in");
    expect(writeDocument({ ...design, joint: { type: "mitered_half_blind" } })["joint"]).toEqual({
      type: "mitered_half_blind",
    });
    const ends = {
      ...design,
      joint: {
        type: "mitered_half_blind",
        top: 12.7,
        topStyle: "half_pin",
        bottom: 6.35,
        bottomStyle: "half_tail",
      },
    } as const;
    expect(writeDocument(ends)["joint"]).toEqual({
      type: "mitered_half_blind",
      top: "1/2",
      bottom: "1/4",
      bottom_style: "half_tail",
    });
    expect(parseDocument(serializeDocument(ends)).joint).toEqual({
      ...ends.joint,
      topStyle: undefined,
    });
  });

  it("writes a secret mitered joint with its lap, and reads it back", () => {
    const design: Design = {
      ...newDesign(152.4, "in"),
      joint: { type: "secret_mitered", lap: 4.7625 },
    };
    expect(writeDocument(design)["joint"]).toEqual({ type: "secret_mitered", lap: "3/16" });
    const joint = parseDocument(serializeDocument(design)).joint;
    expect(joint.type).toBe("secret_mitered");
    expect(joint.type === "secret_mitered" ? joint.lap : 0).toBeCloseTo(4.7625, 9);
  });

  it("writes a secret mitered joint's edge to first pin when set, and reads it back", () => {
    const design: Design = {
      ...newDesign(152.4, "in"),
      joint: { type: "secret_mitered", lap: 6.35, edge: 12.7 },
    };
    expect(writeDocument(design)["joint"]).toEqual({
      type: "secret_mitered",
      lap: "1/4",
      edge: "1/2",
    });
    const joint = parseDocument(serializeDocument(design)).joint;
    expect(joint.type === "secret_mitered" ? joint.edge : 0).toBeCloseTo(12.7, 9);
  });

  it("reads back a mitered half-blind joint", () => {
    const design: Design = {
      ...newDesign(127, "in"),
      tailBoard: { thickness: 12.7 },
      joint: { type: "mitered_half_blind" },
      layout: { type: "even" },
    };
    expect(parseDocument(serializeDocument(design))).toEqual({
      ...design,
      slope: undefined,
      proud: undefined,
      chamfer: undefined,
      tailBoard: { thickness: 12.7, species: undefined },
      pinBoard: {},
      layout: {
        type: "even",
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
      { type: "even", tails: 3, pinWidth: 6.35, endPins: "custom", endPinWidth: 3.175 },
      { type: "even", tails: 3, pin_width: "1/4", end_pins: "custom", end_pin_width: "1/8" },
    ],
    [
      { type: "even", endPins: "full" },
      { type: "even", end_pins: "full" },
    ],
    [
      { type: "graduated", ratio: 1.5 },
      { type: "graduated", ratio: 1.5 },
    ],
    [
      {
        type: "random",
        samePins: false,
        seed: 3,
        pinWidthMin: 6.35,
        pinWidthMax: 12.7,
        variation: 0.2,
      },
      {
        type: "random",
        seed: 3,
        same_pins: false,
        pin_width_min: "1/4",
        pin_width_max: "1/2",
        variation: 0.2,
      },
    ],
    [
      { type: "random", seed: 3, pinWidth: 6.35 },
      { type: "random", seed: 3, pin_width: "1/4" },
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

  it("writes half end pins on a half-blind joint, whose end pins are full unless set", () => {
    const design: Design = {
      ...newDesign(152.4, "in"),
      joint: { type: "half_blind", lap: 4.7625 },
      layout: { type: "even", endPins: "half" },
    };
    expect(writeDocument(design)["layout"]).toEqual({ type: "even", end_pins: "half" });
    expect(parseDocument(serializeDocument(design)).layout).toEqual(design.layout);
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
        samePins: undefined,
        seed: 9,
        tails: 5,
        pinWidth: undefined,
        endPins: undefined,
        endPinWidth: undefined,
        pinWidthMin: undefined,
        pinWidthMax: undefined,
        variation: undefined,
      },
    });
  });
});
