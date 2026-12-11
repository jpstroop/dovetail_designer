import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { rounded } from "../../support/rounded";
import { DocumentError } from "../../../src/core/document/documentError";
import { parseDocument } from "../../../src/core/document/readDocument";
import { readDesign } from "../../../src/core/document/readDocument";

const HEADER = { format: "dovetail-design", version: 1 };

function read(fields: Readonly<Record<string, unknown>>): Design {
  return parseDocument(JSON.stringify({ ...HEADER, ...fields }));
}

function readError(fields: Readonly<Record<string, unknown>>): unknown {
  try {
    read(fields);
  } catch (err) {
    return err;
  }
  return undefined;
}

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
    const design = read(INCH_DESIGN);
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
    const design = read({ ...INCH_DESIGN, units: "mm", width: 150 });
    expect(design.width).toBe(150);
    expect(design.pinBoard.thickness).toBe(0.75);
  });

  it("needs only the header and the width", () => {
    expect(rounded(read({ width: "6" }))).toEqual({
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
    const mitered = read({ width: "6", joint: { type: "mitered", top: "1/2", bottom: "1/4" } });
    expect(mitered.joint).toEqual({ type: "mitered", top: 12.7, bottom: 6.35 });
    expect(read({ width: "6", joint: { type: "through" } }).joint).toEqual({ type: "through" });
    const halfTail = read({
      width: "6",
      joint: { type: "mitered", top: "1/2", miter_style: "half_tail" },
    });
    expect(halfTail.joint).toEqual({ type: "mitered", top: 12.7, miterStyle: "half_tail" });
    const halfPin = read({
      width: "6",
      joint: { type: "mitered", top: "1/2", miter_style: "half_pin" },
    });
    expect(halfPin.joint).toMatchObject({ miterStyle: "half_pin" });
    expect(read({ width: "6", joint: { type: "mitered_half_blind" } }).joint).toEqual({
      type: "mitered_half_blind",
    });
    expect(
      read({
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
    expect(read({ width: "6", joint: { type: "secret_mitered", lap: "1/4" } }).joint).toEqual({
      type: "secret_mitered",
      lap: 6.35,
    });
    const secret = read({
      width: "6",
      joint: { type: "secret_mitered", lap: "1/4", edge: "3/8" },
    }).joint;
    expect(secret.type === "secret_mitered" ? secret.edge : 0).toBeCloseTo(9.525, 9);
    const graduated = read({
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
    const random = read({
      units: "mm",
      width: 150,
      layout: {
        type: "random",
        seed: 4,
        pin_width_min: 5,
        pin_width_max: 9,
        variation: 0.2,
        end_pins: "custom",
        end_pin_width: 6,
      },
    });
    expect(random.layout).toEqual({
      type: "random",
      tails: undefined,
      endPins: "custom",
      endPinWidth: 6,
      seed: 4,
      pinWidthMin: 5,
      pinWidthMax: 9,
      variation: 0.2,
    });
    const custom = read({
      units: "mm",
      width: 150,
      layout: { type: "custom", pin_widths: [5, "1/2in", 5], tail_weights: [1, 2] },
    });
    expect(custom.layout).toEqual({ type: "custom", pinWidths: [5, 12.7, 5], tailWeights: [1, 2] });
    const even = read({ width: "6", layout: { type: "even", pin_width: "1/2" } });
    expect(even.layout).toEqual({
      type: "even",
      tails: undefined,
      endPins: undefined,
      endPinWidth: undefined,
      pinWidth: 12.7,
    });
  });

  it("rejects an unknown choice beside the miter, naming the field", () => {
    expect(() =>
      read({ width: "6", joint: { type: "mitered", top: "1/2", miter_style: "quarter_tail" } }),
    ).toThrow(/^joint.miter_style: expected "half_pin" or "half_tail", got "quarter_tail"$/);
    expect(() =>
      read({ width: "6", joint: { type: "through", miter_style: "half_tail" } }),
    ).toThrow(/^joint.miter_style: unknown field$/);
  });

  it("checks a custom layout's weights against the half tails", () => {
    expect(() =>
      read({
        width: "6",
        joint: { type: "mitered", top: "1/2", bottom: "1/2", miter_style: "half_tail" },
        layout: { type: "custom", pin_widths: ["1/4", "1/4"], tail_weights: [1] },
      }),
    ).toThrow(/^layout.tail_weights: needs 3 entries/);
    const design = read({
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
    const linked = read({ width: "6", $schema: "https://example.com/other.json" });
    expect(linked).toEqual(read({ width: "6" }));
  });

  it("leaves rules between fields to evaluation", () => {
    const design = read({ width: "6", joint: { type: "half_blind", lap: "1" } });
    expect(design.joint).toEqual({ type: "half_blind", lap: 25.4 });
  });

  it("throws a DocumentError", () => {
    expect(readError({})).toBeInstanceOf(DocumentError);
    expect(readError({})).toHaveProperty("name", "DocumentError");
  });

  it("rejects text that isn't JSON", () => {
    expect(() => parseDocument("{")).toThrow(/^not valid JSON: /);
  });

  it("rejects JSON that isn't an object", () => {
    expect(() => parseDocument("[]")).toThrow(/^a design document must be a JSON object$/);
    expect(() => parseDocument("null")).toThrow(/must be a JSON object/);
  });

  it.each<[string, Readonly<Record<string, unknown>>, RegExp]>([
    ["an unknown field", { width: "6", color: "red" }, /^color: unknown field$/],
    [
      "a schema link that isn't text",
      { width: "6", $schema: 3 },
      /^\$schema: expected text, got 3$/,
    ],
    ["render options", { width: "6", render: {} }, /^render: unknown field$/],
    [
      "an unknown board field",
      { width: "6", tail_board: { color: "red" } },
      /^tail_board.color: unknown field$/,
    ],
    [
      "a field another joint takes",
      { width: "6", joint: { type: "half_blind", lap: "1/4", top: "1" } },
      /^joint.top: unknown field$/,
    ],
    [
      "a field another layout takes",
      { width: "6", layout: { type: "even", ratio: 2 } },
      /^layout.ratio: unknown field$/,
    ],
    ["no width", {}, /^width: required$/],
    [
      "a width that isn't a length",
      { width: "six" },
      /^width: cannot read "six" as a length; use forms like 0.75, 3⁄4 or 1-1⁄2$/,
    ],
    ["the wrong units", { units: "cm", width: 6 }, /^units: expected "in" or "mm", got "cm"$/],
    ["a slope as a number", { width: "6", slope: 7 }, /^slope: expected a ratio such as "1:7"/],
    [
      "a board that isn't an object",
      { width: "6", tail_board: "maple" },
      /^tail_board: expected an object, got "maple"$/,
    ],
    [
      "a species that isn't text",
      { width: "6", pin_board: { species: 3 } },
      /^pin_board.species: expected text, got 3$/,
    ],
    ["a joint without a type", { width: "6", joint: {} }, /^joint.type: required$/],
    [
      "an unknown joint type",
      { width: "6", joint: { type: "dado" } },
      /^joint.type: expected "through", "half_blind", "mitered", "mitered_half_blind" or "secret_mitered", got "dado"$/,
    ],
    [
      "a half-blind joint without a lap",
      { width: "6", joint: { type: "half_blind" } },
      /^joint.lap: required$/,
    ],
    [
      "a secret mitered joint without a lap",
      { width: "6", joint: { type: "secret_mitered" } },
      /^joint.lap: required$/,
    ],
    [
      "a secret mitered joint's edge to first pin of zero",
      { width: "6", joint: { type: "secret_mitered", lap: "1/4", edge: "0" } },
      /^joint.edge: must be greater than zero$/,
    ],
    [
      "a secret mitered joint with a layout other than even",
      { width: "6", joint: { type: "secret_mitered", lap: "1/4" }, layout: { type: "graduated" } },
      /^layout.type: a secret mitered joint uses the even layout$/,
    ],
    [
      "a miter style on a secret mitered joint",
      { width: "6", joint: { type: "secret_mitered", lap: "1/4", miter_style: "half_pin" } },
      /^joint.miter_style: unknown field$/,
    ],
    [
      "a mitered joint without miters",
      { width: "6", joint: { type: "mitered" } },
      /^joint: a mitered joint needs a top miter, a bottom miter or both$/,
    ],
    [
      "a lap on a mitered half-blind joint",
      { width: "6", joint: { type: "mitered_half_blind", lap: "1/4" } },
      /^joint.lap: unknown field$/,
    ],
    [
      "an unknown style on a mitered half-blind joint",
      { width: "6", joint: { type: "mitered_half_blind", top: "1/2", top_style: "full" } },
      /^joint.top_style: expected "half_pin" or "half_tail", got "full"$/,
    ],
    [
      "a joint-wide miter style on a mitered half-blind joint",
      { width: "6", joint: { type: "mitered_half_blind", miter_style: "half_tail" } },
      /^joint.miter_style: unknown field$/,
    ],
    [
      "a top style without a top miter",
      { width: "6", joint: { type: "mitered_half_blind", top_style: "half_tail" } },
      /^joint.top_style: set only with top$/,
    ],
    [
      "a bottom style without a bottom miter",
      { width: "6", joint: { type: "mitered_half_blind", bottom_style: "half_tail" } },
      /^joint.bottom_style: set only with bottom$/,
    ],
    [
      "a top miter of 0 on a mitered half-blind joint",
      { width: "6", joint: { type: "mitered_half_blind", top: "0" } },
      /^joint.top: must be greater than zero$/,
    ],
    [
      "a bottom miter of 0 on a mitered half-blind joint",
      { width: "6", joint: { type: "mitered_half_blind", bottom: "0" } },
      /^joint.bottom: must be greater than zero$/,
    ],
    [
      "an unknown layout type",
      { width: "6", layout: { type: "london" } },
      /^layout.type: expected "even", "graduated", "random" or "custom", got "london"$/,
    ],
    [
      "part of a tail",
      { width: "6", layout: { type: "even", tails: 2.5 } },
      /^layout.tails: expected a whole number, got 2.5$/,
    ],
    [
      "a tail count as text",
      { width: "6", layout: { type: "even", tails: "3" } },
      /^layout.tails: expected a whole number, got "3"$/,
    ],
    [
      "no tails",
      { width: "6", layout: { type: "even", tails: 0 } },
      /^layout.tails: must be a whole number of at least 1$/,
    ],
    [
      "an unknown end pin choice",
      { width: "6", layout: { type: "even", end_pins: "third" } },
      /^layout.end_pins: expected "half", "full" or "custom", got "third"$/,
    ],
    [
      "custom end pins without a width",
      { width: "6", layout: { type: "even", end_pins: "custom" } },
      /^layout.end_pin_width: required when end_pins is "custom"$/,
    ],
    [
      "an end pin width beside full end pins",
      { width: "6", layout: { type: "graduated", end_pins: "full", end_pin_width: "1/4" } },
      /^layout.end_pin_width: set only when end_pins is "custom"$/,
    ],
    [
      "an end pin width without an end pin choice",
      { width: "6", layout: { type: "random", end_pin_width: "1/4" } },
      /^layout.end_pin_width: set only when end_pins is "custom"$/,
    ],
    [
      "a ratio as text",
      { width: "6", layout: { type: "graduated", ratio: "1.5" } },
      /^layout.ratio: expected a number, got "1.5"$/,
    ],
    [
      "a custom layout without pins",
      { width: "6", layout: { type: "custom" } },
      /^layout.pin_widths: required$/,
    ],
    [
      "custom pins that aren't a list",
      { width: "6", layout: { type: "custom", pin_widths: 3 } },
      /^layout.pin_widths: expected a list, got 3$/,
    ],
    [
      "a custom pin that isn't a length",
      { width: "6", layout: { type: "custom", pin_widths: ["1/4", "x"] } },
      /^layout.pin_widths.1: cannot read "x" as a length/,
    ],
    [
      "a tail weight as text",
      { width: "6", layout: { type: "custom", pin_widths: ["1/4", "1/4"], tail_weights: ["1"] } },
      /^layout.tail_weights.0: expected a number, got "1"$/,
    ],
  ])("rejects %s", (_, fields, message) => {
    expect(() => read(fields)).toThrow(message);
  });

  it("rejects a document without the format or version", () => {
    expect(() => parseDocument('{"width": "6"}')).toThrow(
      /^format: expected "dovetail-design", got undefined$/,
    );
    expect(() =>
      parseDocument('{"format": "dovetail-design", "version": 2, "width": "6"}'),
    ).toThrow(/^version: expected 1, got 2$/);
  });
});

describe("readDesign", () => {
  it("reads a document inside another, naming fields by their full path", () => {
    const fields = { ...HEADER, width: "6" };
    expect(readDesign({ fields, path: "designs.0.document" }).width).toBeCloseTo(152.4, 9);
    expect(() => readDesign({ fields: { ...HEADER }, path: "designs.0.document" })).toThrow(
      /^designs\.0\.document\.width: required$/,
    );
    expect(() =>
      readDesign({ fields: { ...HEADER, version: 2, width: "6" }, path: "designs.1.document" }),
    ).toThrow(/^designs\.1\.document\.version: expected 1, got 2$/);
    expect(() =>
      readDesign({ fields: { ...HEADER, width: "0" }, path: "designs.2.document" }),
    ).toThrow(/^designs\.2\.document\.width: must be greater than zero$/);
  });
});
