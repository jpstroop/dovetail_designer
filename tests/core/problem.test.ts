import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { newDesign } from "../../src/core/design/design";
import type { FieldPath } from "../../src/core/document/fieldPath";
import type { Failed } from "../../src/core/evaluate";
import { evaluate } from "../../src/core/evaluate";
import { failsWithin } from "../../src/core/problem";
import { generalProblem } from "../../src/core/problem";
import { problemAt } from "../../src/core/problem";
import { inches } from "../support/makeDesign";

describe("generalProblem", () => {
  it("gives the message only for a problem that names no field", () => {
    expect(generalProblem(evaluate(newDesign(inches(0.25), "in")))).toMatch(/^Pins add up to/);
    expect(generalProblem(evaluate(newDesign(0, "in")))).toBeUndefined();
    expect(generalProblem(evaluate(newDesign(152.4, "in")))).toBeUndefined();
  });
});

describe("problemAt", () => {
  it("gives the message only for the field at fault", () => {
    const failed = evaluate(newDesign(0, "in"));
    expect(problemAt(failed, "width")).toBe("Must be greater than zero");
    expect(problemAt(failed, "slope")).toBeUndefined();
    expect(problemAt(evaluate(newDesign(152.4, "in")), "width")).toBeUndefined();
  });
});

describe("failsWithin", () => {
  it("finds a failing field at or under any of the paths", () => {
    const failed = evaluate(newDesign(0, "in"));
    expect(failsWithin(failed, ["slope", "width"])).toBe(true);
    expect(failsWithin(failed, ["slope"])).toBe(false);
    const at = (field: FieldPath | undefined): Failed => ({ kind: "failed", message: "x", field });
    expect(failsWithin(at("layout.pin_widths.2"), ["layout"])).toBe(true);
    expect(failsWithin(at("layout.pin_width_min"), ["layout.pin_width"])).toBe(false);
    expect(failsWithin(at(undefined), ["width"])).toBe(false);
    expect(failsWithin(evaluate(newDesign(152.4, "in")), ["width"])).toBe(false);
  });
});
