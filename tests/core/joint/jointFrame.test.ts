import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { settle } from "../../../src/core/design/design";
import type { MiteredHalfBlindJoint } from "../../../src/core/joint/joint";
import { jointFrame } from "../../../src/core/joint/jointFrame";
import { suggestedMiter } from "../../../src/core/joint/jointFrame";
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
      endMiter: false,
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
      endMiter: false,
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
    expect(frame.endMiter).toBe(false);
  });

  it("runs a half-tail mitered half-blind joint's tails to both edges, with nothing proud", () => {
    const design = makeDesign({ joint: { type: "mitered_half_blind" } });
    expect(jointFrame(settle({ ...design, proud: inches(0.0625) }))).toEqual({
      tailStart: 0,
      spanStart: 0,
      spanEnd: 6 * INCH,
      tailProud: 0,
      pinProud: 0,
      lap: 0,
      endMiter: true,
    });
  });

  it.each([
    [{}, 0.75, 5.25],
    [{ bottom: inches(0.5) }, 0.5, 5.25],
    [{ top: inches(5) }, 0.25, 1],
    [{ bottom: inches(1), top: inches(2) }, 1, 4],
  ])(
    "gives a half-pin mitered half-blind joint's bands %j or their suggestions",
    (bands, start, end) => {
      const joint: MiteredHalfBlindJoint = {
        type: "mitered_half_blind",
        miterStyle: "half_pin",
        ...bands,
      };
      const frame = jointFrame(settle(makeDesign({ joint })));
      expect(frame.spanStart).toBeCloseTo(inches(start), 9);
      expect(frame.spanEnd).toBeCloseTo(inches(end), 9);
      expect(frame.endMiter).toBe(true);
    },
  );

  it("suggests a miter band of a quarter of the width the other leaves, at most the pin board", () => {
    const design = settle(makeDesign());
    expect(suggestedMiter(design, 0)).toBeCloseTo(inches(0.75), 9);
    expect(suggestedMiter(design, inches(4))).toBeCloseTo(inches(0.5), 9);
  });
});
