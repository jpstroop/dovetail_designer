import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { settle } from "../../../src/core/design/design";
import { jointFrame } from "../../../src/core/joint/jointFrame";
import { INCH } from "../../makeDesign";
import { inches } from "../../makeDesign";
import { makeDesign } from "../../makeDesign";

describe("jointFrame", () => {
  it("frames a through joint across the whole width", () => {
    expect(jointFrame(settle(makeDesign({ proud: 0.0625 })))).toEqual({
      tailStart: 0,
      spanStart: 0,
      spanEnd: 6 * INCH,
      tailProud: 0.0625 * INCH,
      pinProud: 0.0625 * INCH,
      lap: 0,
    });
  });

  it("hides a half-blind joint's tails behind the lap", () => {
    const lap = inches(0.25);
    const design = makeDesign({ joint: { type: "half_blind", lap }, proud: 0.0625 });
    expect(jointFrame(settle(design))).toEqual({
      tailStart: lap,
      spanStart: 0,
      spanEnd: 6 * INCH,
      tailProud: 0,
      pinProud: 0.0625 * INCH,
      lap,
    });
  });

  it.each([
    [{ top: inches(1), bottom: inches(0.5) }, 0.5, 5],
    [{ top: inches(1) }, 0, 5],
    [{ bottom: inches(1) }, 1, 6],
  ])("leaves the miters %j out of the span", (miters, start, end) => {
    const frame = jointFrame(settle(makeDesign({ joint: { type: "mitered", ...miters } })));
    expect(frame.spanStart).toBeCloseTo(inches(start), 9);
    expect(frame.spanEnd).toBeCloseTo(inches(end), 9);
  });
});
