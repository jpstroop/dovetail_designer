import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { validDesign } from "../support/schemas";
import { DESIGN_HEADER } from "../support/documents";
import { designDocument } from "../support/documents";
import { readerTakesDesign } from "../support/schemas";

describe("dovetail-design.schema.json on fields it rejects", () => {
  it.each<[string, unknown]>([
    ["text that isn't an object", "6"],
    ["no format", { version: 1, width: "6" }],
    ["another format", { ...designDocument({}), format: "dovetail-designs" }],
    ["no version", { format: "dovetail-design", width: "6" }],
    ["another version", { ...designDocument({}), version: 2 }],
    ["no width", DESIGN_HEADER],
    ["an unknown field", designDocument({ color: "red" })],
    ["a schema link that isn't text", designDocument({ $schema: 3 })],
    ["unknown units", designDocument({ units: "cm" })],
    ["a width that is true", designDocument({ width: true })],
    ["a width that is null", designDocument({ width: null })],
    ["a width of zero", designDocument({ width: 0 })],
    ["a width of zero as text", designDocument({ width: "0" })],
    ["a width of zero as a fraction", designDocument({ width: "0-0/4" })],
    ["a negative width", designDocument({ width: -1 })],
    ["a width that isn't a length", designDocument({ width: "six" })],
    ["a width with a zero denominator", designDocument({ width: "1/0" })],
    ["a width in feet", designDocument({ width: "3/4 ft" })],
    ["a decimal fraction", designDocument({ width: "1.5/2" })],
    ["a negative proud", designDocument({ proud: -1 })],
    ["a negative proud as text", designDocument({ proud: "-1/8" })],
    ["a slope as a number", designDocument({ slope: 7 })],
    ["a slope of zero", designDocument({ slope: "1:0.0" })],
    ["a slope that isn't 1:N", designDocument({ slope: "2:7" })],
    ["an unknown board field", designDocument({ tail_board: { color: "red" } })],
    ["a board that isn't an object", designDocument({ pin_board: "walnut" })],
    ["a board thickness of zero", designDocument({ tail_board: { thickness: "0" } })],
    ["an unknown species", designDocument({ tail_board: { species: "teak" } })],
    ["a short color", designDocument({ tail_board: { species: "#12345" } })],
    ["a species that isn't text", designDocument({ tail_board: { species: 3 } })],
    ["a joint that isn't an object", designDocument({ joint: "through" })],
    ["a joint without a type", designDocument({ joint: { lap: "1/4" } })],
    ["an unknown joint type", designDocument({ joint: { type: "box" } })],
    ["a half-blind joint without a lap", designDocument({ joint: { type: "half_blind" } })],
    [
      "a half-blind joint with an edge",
      designDocument({ joint: { type: "half_blind", lap: "1/4", edge: "1/2" } }),
    ],
    ["a through joint with a lap", designDocument({ joint: { type: "through", lap: "1/4" } })],
    ["a mitered joint without a miter", designDocument({ joint: { type: "mitered" } })],
    [
      "an unknown miter style",
      designDocument({ joint: { type: "mitered", top: "1/2", miter_style: "full" } }),
    ],
    [
      "a mitered half-blind joint with a lap",
      designDocument({ joint: { type: "mitered_half_blind", lap: "1/4" } }),
    ],
    [
      "a mitered half-blind joint with a top miter of 0",
      designDocument({ joint: { type: "mitered_half_blind", top: 0 } }),
    ],
    [
      "a mitered half-blind joint with an unknown style",
      designDocument({ joint: { type: "mitered_half_blind", top: "1/2", top_style: "full" } }),
    ],
    [
      "a mitered half-blind joint with a joint-wide miter style",
      designDocument({
        joint: { type: "mitered_half_blind", top: "1/2", miter_style: "half_tail" },
      }),
    ],
    [
      "a mitered half-blind joint with a top style but no top miter",
      designDocument({ joint: { type: "mitered_half_blind", top_style: "half_tail" } }),
    ],
    [
      "a mitered half-blind joint with a bottom style but no bottom miter",
      designDocument({ joint: { type: "mitered_half_blind", bottom_style: "half_pin" } }),
    ],
    ["a secret mitered joint without a lap", designDocument({ joint: { type: "secret_mitered" } })],
    [
      "a secret mitered joint with a top miter",
      designDocument({ joint: { type: "secret_mitered", lap: "1/4", top: "1/2" } }),
    ],
    [
      "a secret mitered joint with a graduated layout",
      designDocument({
        joint: { type: "secret_mitered", lap: "1/4" },
        layout: { type: "graduated" },
      }),
    ],
    ["a layout that isn't an object", designDocument({ layout: "even" })],
    ["a layout without a type", designDocument({ layout: { tails: 3 } })],
    ["an unknown layout type", designDocument({ layout: { type: "spiral" } })],
    [
      "custom end pins without a width",
      designDocument({ layout: { type: "even", end_pins: "custom" } }),
    ],
    [
      "an end pin width without end pins",
      designDocument({ layout: { type: "even", end_pin_width: "1/8" } }),
    ],
    [
      "an end pin width with half end pins",
      designDocument({ layout: { type: "random", end_pins: "half", end_pin_width: "1/8" } }),
    ],
    ["unknown end pins", designDocument({ layout: { type: "even", end_pins: "none" } })],
    ["no tails", designDocument({ layout: { type: "even", tails: 0 } })],
    ["a fraction of a tail", designDocument({ layout: { type: "even", tails: 1.5 } })],
    ["a tail count as text", designDocument({ layout: { type: "even", tails: "3" } })],
    [
      "a tail count past the safe whole numbers",
      designDocument({ layout: { type: "even", tails: 1e17 } }),
    ],
    ["a ratio on an even layout", designDocument({ layout: { type: "even", ratio: 1.5 } })],
    ["a graduated ratio of zero", designDocument({ layout: { type: "graduated", ratio: 0 } })],
    ["a negative seed", designDocument({ layout: { type: "random", seed: -1 } })],
    ["a variation of 1", designDocument({ layout: { type: "random", variation: 1 } })],
    [
      "a pin width on a random layout with varied pins",
      designDocument({ layout: { type: "random", same_pins: false, pin_width: "1/4" } }),
    ],
    [
      "a narrowest pin on a random layout with pins all the same width",
      designDocument({ layout: { type: "random", pin_width_min: "1/4" } }),
    ],
    [
      "a widest pin on a random layout with pins all the same width",
      designDocument({ layout: { type: "random", same_pins: true, pin_width_max: "1/4" } }),
    ],
    [
      "a narrowest pin of zero",
      designDocument({ layout: { type: "random", same_pins: false, pin_width_min: 0 } }),
    ],
    [
      "tails on a custom layout",
      designDocument({ layout: { type: "custom", pin_widths: ["1/4", "1/4"], tails: 1 } }),
    ],
    [
      "end pins on a custom layout",
      designDocument({ layout: { type: "custom", pin_widths: ["1/4", "1/4"], end_pins: "full" } }),
    ],
    ["a custom layout without pin widths", designDocument({ layout: { type: "custom" } })],
    [
      "a custom layout with one pin",
      designDocument({ layout: { type: "custom", pin_widths: ["1/4"] } }),
    ],
    [
      "pin widths that aren't a list",
      designDocument({ layout: { type: "custom", pin_widths: "1/4" } }),
    ],
    [
      "a pin width of zero",
      designDocument({ layout: { type: "custom", pin_widths: ["1/4", "0"] } }),
    ],
    [
      "a tail weight of zero",
      designDocument({ layout: { type: "custom", pin_widths: ["1/4", "1/4"], tail_weights: [0] } }),
    ],
    [
      "a tail weight as text",
      designDocument({
        layout: { type: "custom", pin_widths: ["1/4", "1/4"], tail_weights: ["1"] },
      }),
    ],
  ])("rejects, as the reader does, %s", (_, fields) => {
    expect(validDesign(fields)).toBe(false);
    expect(readerTakesDesign(fields)).toBe(false);
  });

  it.each<[string, boolean]>([
    ["0.75", true],
    ["3/4", true],
    ["1-1/2", true],
    ["1 1/2", true],
    ["3⁄8″", true],
    ["19mm", true],
    ["19 mm", true],
    ["2in", true],
    ['2"', true],
    ["  12  ", true],
    ["0.5", true],
    ["00/5", false],
    ["0", false],
    ["0.0", false],
    ["0 0/3", false],
    ["0 1/2", true],
    ["01/4", true],
    ["1/0", false],
    ["1/00", false],
    ["1/10", true],
    [".5", false],
    ["5.", false],
    ["-1", false],
    ["1e2", false],
    ["1/2/3", false],
    ["1 1", false],
    ["3/4 mm in", false],
    ["", false],
    ["1\n", true],
    ["1\nmm", true],
  ])("agrees with the reader on the width %j", (width, takes) => {
    const fields = designDocument({ width });
    expect(readerTakesDesign(fields)).toBe(takes);
    expect(validDesign(fields)).toBe(takes);
  });
});
