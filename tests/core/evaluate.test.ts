import { readFileSync } from "node:fs";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { suggestions } from "../../src/core/design/suggestions";
import { DocumentError } from "../../src/core/document/documentError";
import { parseDocument } from "../../src/core/document/readDocument";
import type { Evaluation } from "../../src/core/evaluate";
import type { Fitted } from "../../src/core/evaluate";
import type { Layout } from "../../src/core/layout/layout";
import { evaluate } from "../../src/core/evaluate";
import type { JSONObject } from "../../src/core/json";
import type { JSONValue } from "../../src/core/json";
import { seededRandom } from "../../src/core/layout/seededRandom";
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
    [0, 6.35],
    [47.9076, 60.6076],
    [93.8537, 106.5537],
    [133.1505, 145.8505],
    [167.128, 179.828],
    [196.85, 203.2],
  ],
  "half_blind_drawer.json": [
    [0, 6.35],
    [31.75, 44.45],
    [69.85, 82.55],
    [107.95, 120.65],
    [146.05, 152.4],
  ],
  "metric_drawer.json": [
    [0, 5],
    [30, 40],
    [65, 75],
    [100, 110],
    [135, 140],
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
    expect(result.summary.rows).toHaveLength(9);
    expect(result.corner.pinBoard.solids.length).toBeGreaterThan(5);
  });

  it("says which field is out of range", () => {
    expect(evaluate(makeDesign({ width: 0 }))).toEqual({
      kind: "failed",
      message: "width: must be greater than zero",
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

const EXTREMES: ReadonlyArray<JSONValue> = [
  0,
  Number.MIN_VALUE,
  1e-300,
  1e-9,
  0.9999999999999999,
  1e9,
  4294967296,
  Number.MAX_SAFE_INTEGER,
  1e300,
  Number.MAX_VALUE,
  `1:0.${"0".repeat(320)}1`,
  "1:0.000000001",
  `1:${"9".repeat(300)}`,
];

const JOINTS: ReadonlyArray<JSONObject> = [
  { type: "through" },
  { type: "half_blind", lap: 0.25 },
  { type: "mitered", top: 0.5, bottom: 0.5, miter_style: "half_tail" },
  { type: "mitered_half_blind", top: 0.5, bottom: 0.5, top_style: "half_tail" },
  { type: "secret_mitered", lap: 0.25, edge: 0.5 },
];

const LAYOUTS: ReadonlyArray<JSONObject> = [
  { type: "even", tails: 4, pin_width: 0.375, end_pins: "custom", end_pin_width: 0.25 },
  { type: "graduated", tails: 4, pin_width: 0.375, ratio: 1.25 },
  { type: "random", tails: 4, seed: 1, pin_width_min: 0.25, pin_width_max: 0.5, variation: 0.5 },
  { type: "custom", pin_widths: [0.25, 0.375, 0.375, 0.25] },
  { type: "custom", pin_widths: [0.25, 0.375, 0.25], tail_weights: [1, 2] },
];

const BASES: ReadonlyArray<JSONObject> = JOINTS.flatMap((joint) =>
  LAYOUTS.map((layout) => {
    const type = joint["type"];
    const proud = typeof type === "string" && ["through", "half_blind", "mitered"].includes(type);
    return {
      format: "dovetail-design",
      version: 1,
      width: 6,
      slope: "1:7",
      proud: proud ? 0.125 : 0,
      chamfer: proud ? 0.03125 : 0,
      tail_board: { thickness: 0.75 },
      pin_board: { thickness: 0.75 },
      joint,
      layout,
    };
  }),
);

type Path = ReadonlyArray<string>;

function isObject(value: JSONValue): value is JSONObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function leaves(value: JSONValue, path: Path = []): ReadonlyArray<Path> {
  if (typeof value === "number" || (typeof value === "string" && path.at(-1) === "slope")) {
    return path[0] === "version" ? [] : [path];
  }
  if (Array.isArray(value)) {
    return value.flatMap((entry: JSONValue, index) => leaves(entry, [...path, String(index)]));
  }
  if (isObject(value)) {
    return Object.entries(value).flatMap(([key, entry]) => leaves(entry, [...path, key]));
  }
  return [];
}

function replaced(value: JSONValue, path: Path, next: JSONValue): JSONValue {
  const [key, ...rest] = path;
  if (key === undefined) {
    return next;
  }
  if (Array.isArray(value)) {
    return value.map((entry: JSONValue, index) =>
      String(index) === key ? replaced(entry, rest, next) : entry,
    );
  }
  if (isObject(value)) {
    return { ...value, [key]: replaced(value[key] ?? null, rest, next) };
  }
  return value;
}

function finiteThroughout(value: unknown): boolean {
  if (typeof value === "number") {
    return Number.isFinite(value);
  }
  if (typeof value === "string") {
    return !/NaN|Infinity/.test(value);
  }
  if (typeof value === "object" && value !== null) {
    return Object.values(value).every(finiteThroughout);
  }
  return true;
}

function holdsUp(source: JSONValue): void {
  const text = JSON.stringify(source);
  let design;
  try {
    design = parseDocument(text);
  } catch (error) {
    expect(error).toBeInstanceOf(DocumentError);
    return;
  }
  const evaluation = evaluate(design);
  suggestions(design);
  expect(finiteThroughout(evaluation), text).toBe(true);
}

describe("evaluate on any document the reader accepts", () => {
  const units = BASES.flatMap((base) => [base, { ...base, units: "mm" }]);

  const label = (base: JSONObject): string =>
    [base["joint"], base["layout"]]
      .map((part) => (part !== undefined && isObject(part) ? JSON.stringify(part["type"]) : ""))
      .concat(JSON.stringify(base["units"] ?? "in"))
      .join(", ");

  it.each(units.map((base) => [label(base), base] as const))(
    "never throws with any one field extreme: %s",
    (_, base) => {
      for (const path of leaves(base)) {
        for (const extreme of EXTREMES) {
          holdsUp(replaced(base, path, extreme));
        }
      }
    },
  );

  it("never throws with many fields extreme at once", () => {
    const next = seededRandom(19);
    const pick = <T>(items: ReadonlyArray<T>): T | undefined =>
      items[Math.floor(next() * items.length)];
    for (let round = 0; round < 500; round += 1) {
      const base = pick(units) ?? {};
      const source = leaves(base).reduce<JSONValue>(
        (built, path) => (next() < 0.4 ? replaced(built, path, pick(EXTREMES) ?? 0) : built),
        base,
      );
      holdsUp(source);
    }
  });

  it("never throws on a custom layout with very many pins", () => {
    const layout = { type: "custom", pin_widths: Array.from({ length: 100000 }, () => 0.001) };
    holdsUp({ ...BASES[0], layout });
  });
});
