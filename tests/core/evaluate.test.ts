import { readFileSync } from "node:fs";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { parseDocument } from "../../src/core/document/readDocument";
import type { Evaluation } from "../../src/core/evaluate";
import type { Fitted } from "../../src/core/evaluate";
import type { Layout } from "../../src/core/layout/layout";
import { evaluate } from "../../src/core/evaluate";
import { inches } from "../support/makeDesign";
import { makeDesign } from "../support/makeDesign";

const EXAMPLES = join(import.meta.dirname, "../fixtures/examples");

function fittedOf(evaluation: Evaluation): Fitted {
  if (evaluation.kind === "failed") {
    throw new Error(evaluation.message);
  }
  return evaluation;
}

function example(name: string): Fitted {
  return fittedOf(evaluate(parseDocument(readFileSync(join(EXAMPLES, name), "utf8"))));
}

const PIN_POSITIONS: Readonly<Record<string, ReadonlyArray<readonly [number, number]>>> = {
  "blanket_chest.json": [
    [0, 12.7],
    [46.4344, 62.3094],
    [96.0438, 111.9188],
    [145.6531, 161.5281],
    [195.2625, 211.1375],
    [244.8719, 260.7469],
    [294.4812, 310.3562],
    [344.0906, 359.9656],
    [393.7, 406.4],
  ],
  "graduated_drawer.json": [
    [0, 12.7],
    [50.4796, 63.1796],
    [93.4033, 106.1033],
    [130.2823, 142.9823],
    [162.3255, 175.0255],
    [190.5, 203.2],
  ],
  "half_blind_drawer.json": [
    [0, 12.7],
    [34.925, 47.625],
    [69.85, 82.55],
    [104.775, 117.475],
    [139.7, 152.4],
  ],
  "metric_drawer.json": [
    [0, 10],
    [32.5, 42.5],
    [65, 75],
    [97.5, 107.5],
    [130, 140],
  ],
  "mitered_box.json": [
    [6.35, 12.7],
    [35.9833, 48.6833],
    [71.9667, 84.6667],
    [107.95, 114.3],
  ],
  "narrow_pin_drawer.json": [
    [0, 6.35],
    [26.9875, 33.3375],
    [53.975, 60.325],
    [80.9625, 87.3125],
    [107.95, 114.3],
  ],
  "small_box.json": [
    [0, 9.525],
    [33.3375, 42.8625],
    [66.675, 76.2],
  ],
  "through_even.json": [
    [0, 12.7],
    [29.6333, 42.3333],
    [59.2667, 71.9667],
    [88.9, 101.6],
  ],
  "tool_tote.json": [
    [0, 9.525],
    [33.655, 46.355],
    [82.55, 95.25],
    [131.445, 144.145],
    [168.275, 177.8],
  ],
};

describe("evaluate", () => {
  it("fits a design and works out everything drawn from it", () => {
    const result = fittedOf(evaluate(makeDesign({ proud: 0.125 })));
    expect(result.kind).toBe("fitted");
    expect(result.design.slope).toBe(7);
    expect(result.layout.pins).toHaveLength(5);
    expect(result.chamfer).toBeCloseTo(inches(1 / 16), 9);
    expect(result.sections.pins).toHaveLength(5);
    expect(result.view.tails).toHaveLength(1);
    expect(result.dimensions.dimensions.at(-1)?.label).toBe("6″");
    expect(result.ruler.carries).toHaveLength(4);
    expect(result.summary.rows).toHaveLength(9);
    expect(result.corner.pinBoard.solids.length).toBeGreaterThan(5);
  });

  it("gives the suggested chamfer beside the chamfer given", () => {
    const result = fittedOf(evaluate(makeDesign({ proud: 0.125, chamfer: 1 / 32 })));
    expect(result.chamfer).toBeCloseTo(inches(1 / 32), 9);
    expect(result.suggestedChamfer).toBeCloseTo(inches(1 / 16), 9);
  });

  it("says which field is out of range", () => {
    expect(evaluate(makeDesign({ width: 0 }))).toEqual({
      kind: "failed",
      message: "must be greater than zero",
      field: "width",
    });
  });

  it("says why a layout doesn't fit", () => {
    const layout: Layout = { type: "even", tails: 8, pinWidth: inches(1) };
    const result = evaluate(makeDesign({ layout }));
    expect(result).toEqual({
      kind: "failed",
      message: "pins add up to 8″ at the baseline, leaving no room for tails in 6″",
      field: undefined,
    });
  });

  it("checks the rules between fields", () => {
    const result = evaluate(makeDesign({ joint: { type: "half_blind", lap: inches(1) } }));
    expect(result.kind === "failed" && result.message).toMatch(/^lap \(1″\) must be thinner/);
  });

  it("refuses a design file that stands a half-blind joint proud", () => {
    const file = {
      format: "dovetail-design",
      version: 1,
      width: "6",
      proud: "1/16",
      joint: { type: "half_blind", lap: "1/4" },
    };
    expect(evaluate(parseDocument(JSON.stringify(file)))).toEqual({
      kind: "failed",
      message: "nothing stands proud on a half-blind joint; use 0",
      field: undefined,
    });
  });
});

describe("the examples", () => {
  const names = readdirSync(EXAMPLES)
    .filter((name) => name.endsWith(".json"))
    .sort();

  it("are all here", () => {
    expect(names).toHaveLength(10);
  });

  it.each(names)("%s lays out", (name) => {
    const { layout, design, summary } = example(name);
    expect(layout.pins.length).toBeGreaterThanOrEqual(2);
    expect(layout.tails).toHaveLength(layout.pins.length - 1);
    for (const { low, high } of layout.tails) {
      expect(high).toBeGreaterThan(low);
    }
    expect(layout.pins[0]?.low).toBeGreaterThanOrEqual(0);
    expect(layout.pins.at(-1)?.high).toBeLessThanOrEqual(design.width + 1e-9);
    expect(summary.rows).toHaveLength(2 * layout.pins.length - 1);
  });

  it.each(Object.entries(PIN_POSITIONS))("%s places its pins as before", (name, positions) => {
    const pins = example(name).layout.pins.map((pin) => [pin.low, pin.high]);
    expect(pins).toHaveLength(positions.length);
    pins.forEach(([low, high], index) => {
      expect(low).toBeCloseTo(positions[index]?.[0] ?? Number.NaN, 3);
      expect(high).toBeCloseTo(positions[index]?.[1] ?? Number.NaN, 3);
    });
  });

  it("random_through.json keeps its seeded pins in range", () => {
    const { layout } = example("random_through.json");
    expect(layout.pins).toHaveLength(6);
    for (const pin of layout.pins.slice(1, -1)) {
      expect(pin.high - pin.low).toBeGreaterThanOrEqual(inches(3 / 8));
      expect(pin.high - pin.low).toBeLessThanOrEqual(inches(7 / 8));
    }
    expect(example("random_through.json").layout).toEqual(layout);
  });

  it("chamfer their proud ends half the proud", () => {
    expect(example("blanket_chest.json").chamfer).toBeCloseTo(inches(3 / 32), 9);
    expect(example("small_box.json").chamfer).toBeCloseTo(inches(3 / 32), 9);
  });
});
