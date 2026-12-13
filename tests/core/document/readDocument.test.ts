import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { rounded } from "../../support/rounded";
import { DESIGN_HEADER } from "../../support/documents";
import { readFields } from "../../support/documents";
import { problemOf } from "../../support/problemOf";
import { readDesign } from "../../../src/core/document/readDocument";

const INCH_DESIGN = {
  width: "6",
  slope: "1:8",
  tail_board: { thickness: "1/2", species: "maple" },
  pin_board: { thickness: 0.75 },
  joint: { type: "half_blind", lap: "3/16" },
  layout: { type: "even", tails: 3, pin_width: "1/8" },
};

describe("parseDocument", () => {
  it("reads lengths in inches by default", () => {
    const design = readFields(INCH_DESIGN);
    expect(design.units).toBe("in");
    expect(design.width).toBeCloseTo(152.4, 9);
    expect(design.slope).toBe(8);
    expect(design.tailBoard).toEqual({ thickness: 12.7, species: "maple" });
    expect(design.pinBoard.thickness).toBeCloseTo(19.05, 9);
    expect(rounded(design.joint)).toEqual({ type: "half_blind", lap: 4.7625 });
    expect(rounded(design.layout)).toEqual({
      type: "even",
      tails: 3,
      endPins: undefined,
      endPinWidth: undefined,
      pinWidth: 3.175,
    });
  });

  it("reads lengths in millimeters", () => {
    const design = readFields({ ...INCH_DESIGN, units: "mm", width: 150 });
    expect(design.width).toBe(150);
    expect(design.pinBoard.thickness).toBe(0.75);
  });

  it("needs only the header and the width", () => {
    expect(rounded(readFields({ width: "6" }))).toEqual({
      units: "in",
      width: 152.4,
      slope: undefined,
      proud: undefined,
      chamfer: undefined,
      tailBoard: {},
      pinBoard: {},
      joint: { type: "through" },
      layout: { type: "even" },
    });
  });

  it("reads every field of every joint and layout", () => {
    const mitered = readFields({
      width: "6",
      joint: { type: "mitered", top: "1/2", bottom: "1/4" },
    });
    expect(mitered.joint).toEqual({ type: "mitered", top: 12.7, bottom: 6.35 });
    expect(readFields({ width: "6", joint: { type: "through" } }).joint).toEqual({
      type: "through",
    });
    const halfTail = readFields({
      width: "6",
      joint: { type: "mitered", top: "1/2", miter_style: "half_tail" },
    });
    expect(halfTail.joint).toEqual({ type: "mitered", top: 12.7, miterStyle: "half_tail" });
    const halfPin = readFields({
      width: "6",
      joint: { type: "mitered", top: "1/2", miter_style: "half_pin" },
    });
    expect(halfPin.joint).toMatchObject({ miterStyle: "half_pin" });
    expect(readFields({ width: "6", joint: { type: "mitered_half_blind" } }).joint).toEqual({
      type: "mitered_half_blind",
    });
    expect(
      readFields({
        width: "6",
        joint: {
          type: "mitered_half_blind",
          top: "1/2",
          top_style: "half_tail",
          bottom: "1/4",
          bottom_style: "half_pin",
        },
      }).joint,
    ).toEqual({
      type: "mitered_half_blind",
      top: 12.7,
      bottom: 6.35,
      topStyle: "half_tail",
      bottomStyle: "half_pin",
    });
    expect(readFields({ width: "6", joint: { type: "secret_mitered", lap: "1/4" } }).joint).toEqual(
      {
        type: "secret_mitered",
        lap: 6.35,
      },
    );
    const secret = readFields({
      width: "6",
      joint: { type: "secret_mitered", lap: "1/4", edge: "3/8" },
    }).joint;
    expect(secret.type === "secret_mitered" ? secret.edge : 0).toBeCloseTo(9.525, 9);
    const graduated = readFields({
      width: "6",
      proud: "1/32",
      chamfer: "1/64",
      layout: { type: "graduated", tails: 4, pin_width: "1/2", ratio: 1.5, end_pins: "full" },
    });
    expect(graduated.proud).toBeCloseTo(0.79375, 9);
    expect(graduated.chamfer).toBeCloseTo(0.396875, 9);
    expect(graduated.layout).toEqual({
      type: "graduated",
      tails: 4,
      endPins: "full",
      endPinWidth: undefined,
      pinWidth: 12.7,
      ratio: 1.5,
    });
    const random = readFields({
      units: "mm",
      width: 150,
      layout: {
        type: "random",
        seed: 4,
        same_pins: false,
        pin_width_min: 5,
        pin_width_max: 9,
        variation: 0.2,
        end_pins: "custom",
        end_pin_width: 6,
      },
    });
    expect(random.layout).toEqual({
      type: "random",
      samePins: false,
      tails: undefined,
      endPins: "custom",
      endPinWidth: 6,
      seed: 4,
      pinWidth: undefined,
      pinWidthMin: 5,
      pinWidthMax: 9,
      variation: 0.2,
    });
    const same = readFields({ units: "mm", width: 150, layout: { type: "random", pin_width: 7 } });
    expect(same.layout).toMatchObject({ type: "random", samePins: undefined, pinWidth: 7 });
    const custom = readFields({
      units: "mm",
      width: 150,
      layout: { type: "custom", pin_widths: [5, "1/2in", 5], tail_weights: [1, 2] },
    });
    expect(custom.layout).toEqual({ type: "custom", pinWidths: [5, 12.7, 5], tailWeights: [1, 2] });
    const even = readFields({ width: "6", layout: { type: "even", pin_width: "1/2" } });
    expect(even.layout).toEqual({
      type: "even",
      tails: undefined,
      endPins: undefined,
      endPinWidth: undefined,
      pinWidth: 12.7,
    });
  });

  it("rejects an unknown choice beside the miter, naming the field", () => {
    expect(
      problemOf(() =>
        readFields({
          width: "6",
          joint: { type: "mitered", top: "1/2", miter_style: "quarter_tail" },
        }),
      ),
    ).toMatch(/^joint.miter_style: expected "half_pin" or "half_tail", got "quarter_tail"$/);
    expect(
      problemOf(() =>
        readFields({ width: "6", joint: { type: "through", miter_style: "half_tail" } }),
      ),
    ).toMatch(/^joint.miter_style: unknown field$/);
  });

  it("checks a custom layout's weights against the half tails", () => {
    expect(
      problemOf(() =>
        readFields({
          width: "6",
          joint: { type: "mitered", top: "1/2", bottom: "1/2", miter_style: "half_tail" },
          layout: { type: "custom", pin_widths: ["1/4", "1/4"], tail_weights: [1] },
        }),
      ),
    ).toMatch(/^layout.tail_weights: needs 3 entries/);
    const design = readFields({
      width: "6",
      joint: { type: "mitered", top: "1/2", bottom: "1/2", miter_style: "half_tail" },
      layout: { type: "custom", pin_widths: ["1/4", "1/4"], tail_weights: [0.5, 1, 0.5] },
    });
    expect(design.layout).toEqual({
      type: "custom",
      pinWidths: [6.35, 6.35],
      tailWeights: [0.5, 1, 0.5],
    });
  });

  it("ignores any schema link, and reads a document without one", () => {
    const linked = readFields({ width: "6", $schema: "https://example.com/other.json" });
    expect(linked).toEqual(readFields({ width: "6" }));
  });

  it("leaves rules between fields to evaluation", () => {
    const design = readFields({ width: "6", joint: { type: "half_blind", lap: "1" } });
    expect(design.joint).toEqual({ type: "half_blind", lap: 25.4 });
  });
});

describe("readDesign", () => {
  it("reads a document inside another, naming fields by their full path", () => {
    const fields = { ...DESIGN_HEADER, width: "6" };
    expect(readDesign({ fields, path: "designs.0.document" }).width).toBeCloseTo(152.4, 9);
    expect(
      problemOf(() => readDesign({ fields: { ...DESIGN_HEADER }, path: "designs.0.document" })),
    ).toMatch(/^designs\.0\.document\.width: required$/);
    expect(
      problemOf(() =>
        readDesign({
          fields: { ...DESIGN_HEADER, version: 2, width: "6" },
          path: "designs.1.document",
        }),
      ),
    ).toMatch(/^designs\.1\.document\.version: expected 1, got 2$/);
    expect(
      problemOf(() =>
        readDesign({ fields: { ...DESIGN_HEADER, width: "0" }, path: "designs.2.document" }),
      ),
    ).toMatch(/^designs\.2\.document\.width: must be greater than zero$/);
  });
});
