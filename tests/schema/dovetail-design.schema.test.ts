import { readFileSync } from "node:fs";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Design } from "../../src/core/design/design";
import { newDesign } from "../../src/core/design/design";
import { DOCUMENT_SCHEMA } from "../../src/core/document/documentFormat";
import { parseDocument } from "../../src/core/document/readDocument";
import { serializeDocument } from "../../src/core/document/writeDocument";
import type { Joint } from "../../src/core/joint/joint";
import { JOINT_TYPES } from "../../src/core/joint/joint";
import { evenOnly } from "../../src/core/joint/joint";
import type { Layout } from "../../src/core/layout/layout";
import { LAYOUT_TYPES } from "../../src/core/layout/layout";
import type { Units } from "../../src/core/units/length";
import { UNITS } from "../../src/core/units/length";
import { START } from "../../src/ui/state/designer";
import { DESIGN_SCHEMA } from "../support/schemas";
import { readerTakes } from "../support/schemas";
import { validDesign } from "../support/schemas";

const EXAMPLES = join(import.meta.dirname, "../fixtures/examples");

const HEADER = { format: "dovetail-design", version: 1 };

type Fields = Readonly<Record<string, unknown>>;

function document(fields: Fields): Fields {
  return { ...HEADER, width: "6", ...fields };
}

function readerTakesDesign(value: unknown): boolean {
  return readerTakes(parseDocument, value);
}

const JOINTS: Readonly<Record<Joint["type"], Joint>> = {
  through: { type: "through" },
  half_blind: { type: "half_blind", lap: 4.7625 },
  mitered: { type: "mitered", top: 12.7, bottom: 6.35, miterStyle: "half_tail" },
  mitered_half_blind: {
    type: "mitered_half_blind",
    top: 12.7,
    bottom: 6.35,
    topStyle: "half_tail",
    bottomStyle: "half_tail",
  },
  secret_mitered: { type: "secret_mitered", lap: 6.35, edge: 12.7 },
};

const LAYOUTS: Readonly<Record<Layout["type"], Layout>> = {
  even: { type: "even", tails: 3, pinWidth: 6.35, endPins: "custom", endPinWidth: 3.175 },
  graduated: { type: "graduated", tails: 4, pinWidth: 6.35, ratio: 1.5, endPins: "full" },
  random: {
    type: "random",
    tails: 5,
    seed: 3,
    pinWidthMin: 6.35,
    pinWidthMax: 12.7,
    variation: 0.2,
    endPins: "half",
  },
  custom: { type: "custom", pinWidths: [6.35, 12.7, 12.7] },
};

function written(units: Units, joint: Joint, layout: Layout): Design {
  return {
    ...newDesign(152.4, units),
    slope: 6.5,
    proud: 0.79375,
    chamfer: 0.396875,
    tailBoard: { thickness: 19.05, species: "maple" },
    pinBoard: { thickness: 19.05, species: "#3b5b7a" },
    joint,
    layout,
  };
}

const EVERY_WRITTEN = UNITS.flatMap((units) =>
  JOINT_TYPES.flatMap((jointType) =>
    LAYOUT_TYPES.filter((layoutType) => !evenOnly(JOINTS[jointType]) || layoutType === "even").map(
      (layoutType): readonly [string, Design] => [
        `${units} ${jointType} ${layoutType}`,
        written(units, JOINTS[jointType], LAYOUTS[layoutType]),
      ],
    ),
  ),
);

describe("dovetail-design.schema.json", () => {
  it("has the id the designer names in the files it writes", () => {
    expect(DESIGN_SCHEMA["$id"]).toBe(DOCUMENT_SCHEMA);
  });

  it.each(readdirSync(EXAMPLES))("takes the example %s", (name) => {
    const fields: unknown = JSON.parse(readFileSync(join(EXAMPLES, name), "utf8"));
    expect(validDesign(fields)).toBe(true);
    expect(readerTakesDesign(fields)).toBe(true);
  });

  it("takes the sample design as the designer writes it", () => {
    expect(validDesign(JSON.parse(serializeDocument(START)))).toBe(true);
  });

  it.each(EVERY_WRITTEN)("takes a written %s design", (_, design) => {
    const fields: unknown = JSON.parse(serializeDocument(design));
    expect(validDesign(fields)).toBe(true);
    expect(readerTakesDesign(fields)).toBe(true);
  });

  it.each<[string, Fields]>([
    ["only the header and width", {}],
    ["another schema link", { $schema: "https://example.com/other.json" }],
    ["lengths as numbers in millimeters", { units: "mm", width: 150, proud: 0 }],
    ["a mixed number with a space", { width: "1 1/2" }],
    ["a mixed number with a dash and spaces", { width: "1 - 1/2" }],
    ["a fraction with Unicode marks", { width: "3⁄8″" }],
    ["a unit in the text", { width: " 19 mm ", proud: "0.75in", chamfer: '1/64"' }],
    ["a zero whole number before a fraction", { width: "0 1/2" }],
    ["a length of zero where zero is allowed", { proud: "0", chamfer: 0 }],
    [
      "a named wood in any case",
      { tail_board: { species: "MAPLE" }, pin_board: { species: "Oak" } },
    ],
    ["a named wood in any Unicode case", { pin_board: { species: "OA\u212A" } }],
    ["a color", { tail_board: { species: "#A1b2C3" } }],
    ["a slope with spaces and a decimal", { slope: " 1 : 6.5 " }],
    ["a bottom miter alone", { joint: { type: "mitered", bottom: "1/2" } }],
    [
      "end pins of a width given",
      { layout: { type: "even", end_pins: "custom", end_pin_width: "1/8" } },
    ],
    [
      "a secret mitered joint with an even layout",
      { joint: { type: "secret_mitered", lap: "1/4" }, layout: { type: "even" } },
    ],
    [
      "tail weights for a half tail",
      {
        joint: { type: "mitered", top: "1/2", miter_style: "half_tail" },
        layout: { type: "custom", pin_widths: ["1/4", "1/2", "1/4"], tail_weights: [1, 2, 0.5] },
      },
    ],
    ["a whole number written as a decimal", { layout: { type: "even", tails: 3.0 } }],
    [
      "a lap thicker than the pin board, left to evaluation",
      { joint: { type: "half_blind", lap: "1" } },
    ],
  ])("takes, as the reader does, %s", (_, fields) => {
    expect(validDesign(document(fields))).toBe(true);
    expect(readerTakesDesign(document(fields))).toBe(true);
  });

  it.each<[string, unknown]>([
    ["text that isn't an object", "6"],
    ["no format", { version: 1, width: "6" }],
    ["another format", { ...document({}), format: "dovetail-designs" }],
    ["no version", { format: "dovetail-design", width: "6" }],
    ["another version", { ...document({}), version: 2 }],
    ["no width", HEADER],
    ["an unknown field", document({ color: "red" })],
    ["a schema link that isn't text", document({ $schema: 3 })],
    ["unknown units", document({ units: "cm" })],
    ["a width that is true", document({ width: true })],
    ["a width that is null", document({ width: null })],
    ["a width of zero", document({ width: 0 })],
    ["a width of zero as text", document({ width: "0" })],
    ["a width of zero as a fraction", document({ width: "0-0/4" })],
    ["a negative width", document({ width: -1 })],
    ["a width that isn't a length", document({ width: "six" })],
    ["a width with a zero denominator", document({ width: "1/0" })],
    ["a width in feet", document({ width: "3/4 ft" })],
    ["a decimal fraction", document({ width: "1.5/2" })],
    ["a negative proud", document({ proud: -1 })],
    ["a negative proud as text", document({ proud: "-1/8" })],
    ["a slope as a number", document({ slope: 7 })],
    ["a slope of zero", document({ slope: "1:0.0" })],
    ["a slope that isn't 1:N", document({ slope: "2:7" })],
    ["an unknown board field", document({ tail_board: { color: "red" } })],
    ["a board that isn't an object", document({ pin_board: "walnut" })],
    ["a board thickness of zero", document({ tail_board: { thickness: "0" } })],
    ["an unknown species", document({ tail_board: { species: "teak" } })],
    ["a short color", document({ tail_board: { species: "#12345" } })],
    ["a species that isn't text", document({ tail_board: { species: 3 } })],
    ["a joint that isn't an object", document({ joint: "through" })],
    ["a joint without a type", document({ joint: { lap: "1/4" } })],
    ["an unknown joint type", document({ joint: { type: "box" } })],
    ["a half-blind joint without a lap", document({ joint: { type: "half_blind" } })],
    [
      "a half-blind joint with an edge",
      document({ joint: { type: "half_blind", lap: "1/4", edge: "1/2" } }),
    ],
    ["a through joint with a lap", document({ joint: { type: "through", lap: "1/4" } })],
    ["a mitered joint without a miter", document({ joint: { type: "mitered" } })],
    [
      "an unknown miter style",
      document({ joint: { type: "mitered", top: "1/2", miter_style: "full" } }),
    ],
    [
      "a mitered half-blind joint with a lap",
      document({ joint: { type: "mitered_half_blind", lap: "1/4" } }),
    ],
    [
      "a mitered half-blind joint with a top miter of 0",
      document({ joint: { type: "mitered_half_blind", top: 0 } }),
    ],
    [
      "a mitered half-blind joint with an unknown style",
      document({ joint: { type: "mitered_half_blind", top: "1/2", top_style: "full" } }),
    ],
    [
      "a mitered half-blind joint with a joint-wide miter style",
      document({ joint: { type: "mitered_half_blind", top: "1/2", miter_style: "half_tail" } }),
    ],
    [
      "a mitered half-blind joint with a top style but no top miter",
      document({ joint: { type: "mitered_half_blind", top_style: "half_tail" } }),
    ],
    [
      "a mitered half-blind joint with a bottom style but no bottom miter",
      document({ joint: { type: "mitered_half_blind", bottom_style: "half_pin" } }),
    ],
    ["a secret mitered joint without a lap", document({ joint: { type: "secret_mitered" } })],
    [
      "a secret mitered joint with a top miter",
      document({ joint: { type: "secret_mitered", lap: "1/4", top: "1/2" } }),
    ],
    [
      "a secret mitered joint with a graduated layout",
      document({ joint: { type: "secret_mitered", lap: "1/4" }, layout: { type: "graduated" } }),
    ],
    ["a layout that isn't an object", document({ layout: "even" })],
    ["a layout without a type", document({ layout: { tails: 3 } })],
    ["an unknown layout type", document({ layout: { type: "spiral" } })],
    ["custom end pins without a width", document({ layout: { type: "even", end_pins: "custom" } })],
    [
      "an end pin width without end pins",
      document({ layout: { type: "even", end_pin_width: "1/8" } }),
    ],
    [
      "an end pin width with half end pins",
      document({ layout: { type: "random", end_pins: "half", end_pin_width: "1/8" } }),
    ],
    ["unknown end pins", document({ layout: { type: "even", end_pins: "none" } })],
    ["no tails", document({ layout: { type: "even", tails: 0 } })],
    ["a fraction of a tail", document({ layout: { type: "even", tails: 1.5 } })],
    ["a tail count as text", document({ layout: { type: "even", tails: "3" } })],
    [
      "a tail count past the safe whole numbers",
      document({ layout: { type: "even", tails: 1e17 } }),
    ],
    ["a ratio on an even layout", document({ layout: { type: "even", ratio: 1.5 } })],
    ["a graduated ratio of zero", document({ layout: { type: "graduated", ratio: 0 } })],
    ["a negative seed", document({ layout: { type: "random", seed: -1 } })],
    ["a variation of 1", document({ layout: { type: "random", variation: 1 } })],
    ["a pin width on a random layout", document({ layout: { type: "random", pin_width: "1/4" } })],
    ["a narrowest pin of zero", document({ layout: { type: "random", pin_width_min: 0 } })],
    [
      "tails on a custom layout",
      document({ layout: { type: "custom", pin_widths: ["1/4", "1/4"], tails: 1 } }),
    ],
    [
      "end pins on a custom layout",
      document({ layout: { type: "custom", pin_widths: ["1/4", "1/4"], end_pins: "full" } }),
    ],
    ["a custom layout without pin widths", document({ layout: { type: "custom" } })],
    ["a custom layout with one pin", document({ layout: { type: "custom", pin_widths: ["1/4"] } })],
    ["pin widths that aren't a list", document({ layout: { type: "custom", pin_widths: "1/4" } })],
    ["a pin width of zero", document({ layout: { type: "custom", pin_widths: ["1/4", "0"] } })],
    [
      "a tail weight of zero",
      document({ layout: { type: "custom", pin_widths: ["1/4", "1/4"], tail_weights: [0] } }),
    ],
    [
      "a tail weight as text",
      document({ layout: { type: "custom", pin_widths: ["1/4", "1/4"], tail_weights: ["1"] } }),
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
    const fields = document({ width });
    expect(readerTakesDesign(fields)).toBe(takes);
    expect(validDesign(fields)).toBe(takes);
  });

  it("leaves to the reader tail weights that don't match the pins, which a schema can't count", () => {
    const fields = document({
      layout: { type: "custom", pin_widths: ["1/4", "1/4", "1/4"], tail_weights: [1] },
    });
    expect(validDesign(fields)).toBe(true);
    expect(readerTakesDesign(fields)).toBe(false);
  });

  it("leaves to the reader lengths too large to be finite in millimeters, which a schema can't convert", () => {
    expect(validDesign(document({ width: 1e308 }))).toBe(true);
    expect(readerTakesDesign(document({ width: 1e308 }))).toBe(false);
    expect(validDesign(document({ width: "9".repeat(400) }))).toBe(true);
    expect(readerTakesDesign(document({ width: "9".repeat(400) }))).toBe(false);
  });
});
