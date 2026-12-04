import { describe } from "vitest";
import type { Layout } from "../../../src/core/layout/layout";
import { expect } from "vitest";
import { it } from "vitest";
import { fitted } from "../../makeDesign";
import { inches } from "../../makeDesign";
import { makeDesign } from "../../makeDesign";

describe("fitJoint", () => {
  it("uses the depth behind the lap", () => {
    const { frame, layout } = fitted(
      makeDesign({ joint: { type: "half_blind", lap: inches(0.25) } }),
    );
    expect(frame.tailStart).toBeCloseTo(inches(0.25), 9);
    expect(layout.inset).toBeCloseTo(inches(0.5) / 7, 9);
    expect(layout.pins).toHaveLength(5);
  });

  it("counts default tails across the dovetailed width only", () => {
    const plain = fitted(makeDesign({ layout: { type: "even" } }));
    const mitered = fitted(
      makeDesign({
        layout: { type: "even" },
        joint: { type: "mitered", top: inches(1.5), bottom: inches(1.5) },
      }),
    );
    expect(plain.layout.tails).toHaveLength(4);
    expect(mitered.layout.tails).toHaveLength(2);
    const second = plain.layout.pins[1];
    expect(second && second.high - second.low).toBeCloseTo(inches(0.375), 9);
  });

  it("measures the gap past proud tails", () => {
    const layout: Layout = { type: "even", tails: 4, pinWidth: inches(0.25) };
    expect(() => fitted(makeDesign({ layout, proud: 0.25 }))).toThrow(
      /^pin 1 is 1⁄8″ at the baseline, which leaves 0″ between the tails at the end of the tail board; make it at least 7⁄32″ at the baseline to leave 1⁄16″ to saw and chop$/,
    );
  });

  it("sizes the chamfer", () => {
    expect(fitted(makeDesign({ proud: 0.125 })).chamfer).toBeCloseTo(inches(1 / 16), 9);
  });

  it("checks a given chamfer", () => {
    const layout: Layout = { type: "even", pinWidth: inches(0.375) };
    expect(() => fitted(makeDesign({ proud: 0.125, layout, chamfer: 1 / 16 }))).toThrow(
      /doesn't fit the proud end/,
    );
  });
});
