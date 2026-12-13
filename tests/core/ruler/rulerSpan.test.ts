import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import type { RulerSpan } from "../../../src/core/ruler/rulerSpan";
import { findRuler } from "../../../src/core/ruler/rulerSpan";
import { rulerSpans } from "../../../src/core/ruler/rulerSpan";

describe("rulerSpans", () => {
  it("runs in whole span steps from the shortest to the longest times the width", () => {
    expect(rulerSpans(100, "mm")).toEqual([130, 140, 150, 160, 170, 180, 190, 200]);
    expect(rulerSpans(4 * CONFIG.inch, "in")).toEqual(
      [5, 5.5, 6, 6.5, 7, 7.5, 8].map((span) => span * CONFIG.inch),
    );
  });

  it("takes only the shortest whole number of reading steps on a board too narrow for any", () => {
    expect(rulerSpans(4, "mm")).toEqual([5]);
  });
});

describe("findRuler", () => {
  it("tries each step in turn, at each the spans from the shortest, and gives the first found", () => {
    const tried: Array<RulerSpan> = [];
    const found = findRuler(100, "mm", [5, 1], (ruler) => {
      tried.push(ruler);
      return ruler.span === 140 && ruler.step === 1 ? "found" : undefined;
    });
    expect(found).toBe("found");
    expect(tried.map(({ span, step }) => `${span}/${step}`)).toEqual([
      ...[130, 140, 150, 160, 170, 180, 190, 200].map((span) => `${span}/5`),
      "130/1",
      "140/1",
    ]);
  });

  it("tries only the shortest spans when told how many, and gives nothing when none fits", () => {
    const tried: Array<number> = [];
    const found = findRuler<string>(
      100,
      "mm",
      [5],
      ({ span }) => {
        tried.push(span);
        return undefined;
      },
      2,
    );
    expect(found).toBeUndefined();
    expect(tried).toEqual([130, 140]);
  });
});
