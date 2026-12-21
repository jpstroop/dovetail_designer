import { describe } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { newDesign } from "../../../src/core/design/design";
import { settle } from "../../../src/core/design/design";
import type { FittedJoint } from "../../../src/core/joint/fitJoint";
import { fitJoint } from "../../../src/core/joint/fitJoint";
import type { Joint } from "../../../src/core/joint/joint";
import type { Layout } from "../../../src/core/layout/layout";
import { expect } from "vitest";
import { it } from "vitest";
import { halfTailJoint } from "../../support/makeDesign";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";

function fitted(design: Design): FittedJoint {
  return fitJoint(settle(design));
}

describe("fitJoint", () => {
  it("uses the depth behind the lap", () => {
    const { frame, layout } = fitted(
      makeDesign({ joint: { type: "half_blind", lap: inches(0.25) } }),
    );
    expect(frame.tailStart).toBeCloseTo(inches(0.25), 9);
    expect(layout.inset).toBeCloseTo(inches(0.5) / 7, 9);
    expect(layout.pins).toHaveLength(5);
  });

  it.each<[Joint, number]>([
    [{ type: "through" }, 0.25],
    [{ type: "half_blind", lap: inches(0.25) }, 0.5],
    [{ type: "mitered", top: inches(0.75) }, 0.25],
    [{ type: "mitered_half_blind" }, 0.5],
    [{ type: "mitered_half_blind", top: inches(0.75) }, 0.5],
    [{ type: "mitered_half_blind", top: inches(0.75), topStyle: "half_tail" }, 0.5],
  ])("sizes end pins the joint's way unless the layout says: %j", (joint, width) => {
    const endWidth = (layout: Layout): number => {
      const { pins } = fitted(makeDesign({ joint, layout })).layout;
      const [bottom] = pins;
      return bottom === undefined ? Number.NaN : bottom.high - bottom.low;
    };
    const even: Layout = { type: "even", tails: 4, pinWidth: inches(0.5) };
    expect(endWidth(even)).toBeCloseTo(inches(width), 9);
    expect(endWidth({ ...even, endPins: "half" })).toBeCloseTo(inches(0.25), 9);
    expect(endWidth({ ...even, endPins: "full" })).toBeCloseTo(inches(0.5), 9);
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
      /^pin 1 is 1⁄8″ at the baseline, which leaves 0″ between the tails at the end of the tail board; make it at least 11⁄64″ at the baseline to leave 1⁄64″ to saw and chop$/,
    );
  });

  it("leaves 1⁄64″ to saw and chop", () => {
    const layout: Layout = { type: "even", tails: 4, pinWidth: inches(7 / 32), endPins: "full" };
    expect(() => fitted(makeDesign({ layout }))).toThrow(
      /^pin 2 is 7⁄32″ at the baseline, which leaves ~0″ between the tails at the end of the tail board; make it at least 15⁄64″ at the baseline to leave 1⁄64″ to saw and chop$/,
    );
    expect(() => fitted(makeDesign({ layout: { ...layout, pinWidth: inches(29 / 128) } }))).toThrow(
      /leaves ~1⁄64″ .* at least 15⁄64″ at the baseline to leave 1⁄64″ to saw and chop$/,
    );
    expect(
      fitted(makeDesign({ layout: { ...layout, pinWidth: inches(15 / 64) } })).layout.pins,
    ).toHaveLength(5);
  });

  it.each<[string, Joint]>([
    ["through", { type: "through" }],
    ["half-blind", { type: "half_blind", lap: inches(3 / 16) }],
    ["half-pin mitered", { type: "mitered", top: inches(3 / 4), bottom: inches(3 / 4) }],
    ["half-tail mitered", halfTailJoint()],
    ["top half-tail mitered", halfTailJoint(true, false)],
    ["bottom half-tail mitered", halfTailJoint(false, true)],
    ["butt mitered half-blind", { type: "mitered_half_blind" }],
    [
      "half-tail mitered half-blind",
      { type: "mitered_half_blind", top: inches(3 / 4), topStyle: "half_tail" },
    ],
  ])("fits narrow pins with full end pins in a %s joint", (_, joint) => {
    const design: Design = {
      ...newDesign(inches(6), "in"),
      joint,
      layout: { type: "even", pinWidth: inches(1 / 4), endPins: "full" },
    };
    expect(fitted(design).layout.pins.length).toBeGreaterThan(2);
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

  describe("with half tails beside the miters", () => {
    const miter = inches(0.75);
    const even: Layout = { type: "even", tails: 3, pinWidth: inches(0.5) };
    const joint = (top: boolean, bottom: boolean): Joint => ({
      type: "mitered",
      top: top ? miter : undefined,
      bottom: bottom ? miter : undefined,
      miterStyle: "half_tail",
    });

    it("makes each half tail exactly half an even tail, square to the miter", () => {
      const { layout } = fitted(makeDesign({ joint: joint(true, true), layout: even }));
      const widths = layout.tails.map(({ low, high }) => high - low);
      expect(widths).toHaveLength(5);
      expect(widths[1]).toBeCloseTo(inches(0.625), 9);
      expect(widths[0]).toBeCloseTo(inches(0.3125), 9);
      expect(widths[4]).toBeCloseTo(inches(0.3125), 9);
      expect(layout.tails[0]).toMatchObject({ low: miter, straightLow: true, straightHigh: false });
      expect(layout.tails[4]).toMatchObject({ straightLow: false, straightHigh: true });
      expect(layout.tails[4]?.high).toBe(inches(6) - miter);
      expect(layout.pins).toHaveLength(4);
      for (const pin of layout.pins) {
        expect(pin.straightLow || pin.straightHigh).toBe(false);
        expect(pin.high - pin.low).toBeCloseTo(inches(0.5), 9);
      }
    });

    it("keeps an end pin at an edge that isn't mitered", () => {
      const top = fitted(makeDesign({ joint: joint(true, false), layout: even })).layout;
      expect(top.pins[0]).toMatchObject({ low: 0, straightLow: true });
      expect(top.tails.at(-1)).toMatchObject({ high: inches(6) - miter, straightHigh: true });
      const bottom = fitted(makeDesign({ joint: joint(false, true), layout: even })).layout;
      expect(bottom.tails[0]).toMatchObject({ low: miter, straightLow: true });
      expect(bottom.pins.at(-1)).toMatchObject({ high: inches(6), straightHigh: true });
    });

    it("ignores the end pin settings when both edges are half tails", () => {
      const stale: Layout = { ...even, endPins: "custom", endPinWidth: inches(3) };
      const plain = fitted(makeDesign({ joint: joint(true, true), layout: even })).layout;
      expect(fitted(makeDesign({ joint: joint(true, true), layout: stale })).layout).toEqual(plain);
    });

    it("rejects a half tail too small to cut", () => {
      const layout: Layout = {
        type: "custom",
        pinWidths: [inches(0.5), inches(0.5)],
        tailWeights: [0.01, 1, 1],
      };
      expect(() => fitted(makeDesign({ joint: joint(true, true), layout }))).toThrow(
        /^tail 1, a half tail, is ~1⁄64″ at the baseline; make it at least 1⁄16″/,
      );
    });
  });
});
