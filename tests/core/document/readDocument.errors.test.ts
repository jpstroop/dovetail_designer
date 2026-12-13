import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { DocumentError } from "../../../src/core/document/documentError";
import { parseDocument } from "../../../src/core/document/readDocument";
import { problemOf } from "../../support/problemOf";
import { readFields } from "../../support/documents";

function readError(fields: Readonly<Record<string, unknown>>): unknown {
  try {
    readFields(fields);
  } catch (err) {
    return err;
  }
  return undefined;
}

describe("parseDocument on a document it rejects", () => {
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
      "same pins as text",
      { width: "6", layout: { type: "random", same_pins: "yes" } },
      /^layout.same_pins: expected true or false, got "yes"$/,
    ],
    [
      "a pin width beside varied random pins",
      { width: "6", layout: { type: "random", same_pins: false, pin_width: "1/4" } },
      /^layout.pin_width: set only when same_pins is true or left out$/,
    ],
    [
      "a narrowest pin beside random pins all the same width",
      { width: "6", layout: { type: "random", pin_width_min: "1/4" } },
      /^layout.pin_width_min: set only when same_pins is false$/,
    ],
    [
      "a widest pin beside random pins all the same width",
      { width: "6", layout: { type: "random", same_pins: true, pin_width_max: "1/4" } },
      /^layout.pin_width_max: set only when same_pins is false$/,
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
    expect(problemOf(() => readFields(fields))).toMatch(message);
  });

  it("rejects a document without the format or version", () => {
    expect(problemOf(() => parseDocument('{"width": "6"}'))).toMatch(
      /^format: expected "dovetail-design", got undefined$/,
    );
    expect(
      problemOf(() => parseDocument('{"format": "dovetail-design", "version": 2, "width": "6"}')),
    ).toMatch(/^version: expected 1, got 2$/);
  });
});
