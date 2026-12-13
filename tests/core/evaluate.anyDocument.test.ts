import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { suggestions } from "../../src/core/design/suggestions";
import { DocumentError } from "../../src/core/document/documentError";
import { parseDocument } from "../../src/core/document/readDocument";
import { evaluate } from "../../src/core/evaluate";
import type { JSONObject } from "dtaw-common/core";
import type { JSONValue } from "dtaw-common/core";
import { seededRandom } from "../../src/core/layout/seededRandom";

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
  {
    type: "random",
    tails: 4,
    seed: 1,
    same_pins: false,
    pin_width_min: 0.25,
    pin_width_max: 0.5,
    variation: 0.5,
  },
  { type: "random", tails: 4, seed: 1, pin_width: 0.375, variation: 0.5 },
  { type: "custom", pin_widths: [0.25, 0.375, 0.375, 0.25] },
  { type: "custom", pin_widths: [0.25, 0.375, 0.25], tail_weights: [1, 2] },
];

function takes(joint: JSONObject, layout: JSONObject): boolean {
  if (joint["type"] === "secret_mitered") {
    return layout["type"] === "even";
  }
  const halfTails = joint["miter_style"] === "half_tail" || joint["top_style"] === "half_tail";
  return !(halfTails && layout["tail_weights"] !== undefined);
}

const BASES: ReadonlyArray<JSONObject> = JOINTS.flatMap((joint) =>
  LAYOUTS.filter((layout) => takes(joint, layout)).map((layout) => {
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
  suggestions(design, evaluation);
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
      expect(() => parseDocument(JSON.stringify(base))).not.toThrow();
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
