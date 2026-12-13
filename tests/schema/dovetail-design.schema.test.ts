import { readFileSync } from "node:fs";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Design } from "../../src/core/design/design";
import { newDesign } from "../../src/core/design/design";
import { DOCUMENT_SCHEMA } from "../../src/core/document/documentFormat";
import { serializeDocument } from "../../src/core/document/writeDocument";
import type { Joint } from "../../src/core/joint/joint";
import { JOINT_TYPES } from "../../src/core/joint/joint";
import { evenOnly } from "../../src/core/joint/joint";
import type { Layout } from "../../src/core/layout/layout";
import { LAYOUT_TYPES } from "../../src/core/layout/layout";
import type { Units } from "../../src/core/units/length";
import { UNITS } from "../../src/core/units/length";
import { START } from "../../src/ui/state/designer";
import { designDocument } from "../support/documents";
import { readerTakesDesign } from "../support/schemas";
import { DESIGN_SCHEMA } from "../support/schemas";
import { validDesign } from "../support/schemas";

const EXAMPLES = join(import.meta.dirname, "../fixtures/examples");

type Fields = Readonly<Record<string, unknown>>;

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
    samePins: false,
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
    expect(validDesign(designDocument(fields))).toBe(true);
    expect(readerTakesDesign(designDocument(fields))).toBe(true);
  });

  it("leaves to the reader tail weights that don't match the pins, which a schema can't count", () => {
    const fields = designDocument({
      layout: { type: "custom", pin_widths: ["1/4", "1/4", "1/4"], tail_weights: [1] },
    });
    expect(validDesign(fields)).toBe(true);
    expect(readerTakesDesign(fields)).toBe(false);
  });

  it("leaves to the reader lengths too large to be finite in millimeters, which a schema can't convert", () => {
    expect(validDesign(designDocument({ width: 1e308 }))).toBe(true);
    expect(readerTakesDesign(designDocument({ width: 1e308 }))).toBe(false);
    expect(validDesign(designDocument({ width: "9".repeat(400) }))).toBe(true);
    expect(readerTakesDesign(designDocument({ width: "9".repeat(400) }))).toBe(false);
  });
});
