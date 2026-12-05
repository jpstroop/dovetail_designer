import { describe } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { newDesign } from "../../../src/core/design/design";
import type { Joint } from "../../../src/core/joint/joint";
import type { Layout } from "../../../src/core/layout/layout";
import { expect } from "vitest";
import { it } from "vitest";
import { fitted } from "../../makeDesign";
import { halfTailJoint } from "../../makeDesign";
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

  it("leaves London pins 1⁄32″ to saw and chop", () => {
    const layout: Layout = { type: "london", tails: 4, pinWidth: inches(15 / 64) };
    expect(() => fitted(makeDesign({ layout }))).toThrow(
      /^pin 2 is 15⁄64″ at the baseline, which leaves ~1⁄64″ between the tails at the end of the tail board; make it at least 1⁄4″ at the baseline to leave 1⁄32″ to saw and chop$/,
    );
    expect(
      fitted(makeDesign({ layout: { ...layout, pinWidth: inches(1 / 4) } })).layout.pins,
    ).toHaveLength(5);
  });

  it("brings a mitered half-blind joint's London pins to a point at the outer corner", () => {
    const design: Design = {
      ...makeDesign({
        joint: { type: "mitered_half_blind" },
        layout: { type: "london" },
        width: 15.75,
      }),
      slope: 8,
    };
    const { frame, layout } = fitted(design);
    expect(frame.endMiter).toBe(true);
    expect(layout.inset).toBeCloseTo(inches(3 / 32), 9);
    const [first, second] = layout.pins;
    expect(first && first.high - first.low).toBeCloseTo(inches(3 / 16), 9);
    expect(second && second.high - second.low).toBeCloseTo(inches(3 / 16), 9);
    expect(layout.tails[0]).toMatchObject({ low: 0, straightLow: true });
    expect(layout.tails.at(-1)).toMatchObject({ high: inches(15.75), straightHigh: true });
  });

  it("rejects a mitered half-blind joint's pins that would cross before the outer corner", () => {
    const design: Design = {
      ...makeDesign({
        joint: { type: "mitered_half_blind" },
        layout: { type: "even", pinWidth: inches(5 / 32) },
      }),
      slope: 8,
    };
    expect(() => fitted(design)).toThrow(
      /^pin 1 is 5⁄32″ at the baseline, which closes up before the end of the tail board; make it at least 3⁄16″ at the baseline so it comes to a point no sooner than the outer corner$/,
    );
  });

  it("fits a half-pin mitered half-blind joint between its bands, with square end pins", () => {
    const { frame, layout } = fitted(
      makeDesign({ joint: { type: "mitered_half_blind", miterStyle: "half_pin" } }),
    );
    expect(frame.spanStart).toBeCloseTo(inches(0.75), 9);
    expect(layout.pins[0]).toMatchObject({ low: frame.spanStart, straightLow: true });
    expect(layout.pins.at(-1)).toMatchObject({ high: frame.spanEnd, straightHigh: true });
  });

  it.each<[string, Joint]>([
    ["through", { type: "through" }],
    ["half-blind", { type: "half_blind", lap: inches(3 / 16) }],
    ["half-pin mitered", { type: "mitered", top: inches(3 / 4), bottom: inches(3 / 4) }],
    ["half-tail mitered", halfTailJoint()],
    ["top half-tail mitered", halfTailJoint(true, false)],
    ["bottom half-tail mitered", halfTailJoint(false, true)],
    ["half-tail mitered half-blind", { type: "mitered_half_blind" }],
    ["half-pin mitered half-blind", { type: "mitered_half_blind", miterStyle: "half_pin" }],
  ])("fits the default London layout in a %s joint", (_, joint) => {
    const design: Design = {
      ...newDesign(inches(6), "in"),
      joint,
      layout: { type: "london" },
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
      const stale: Layout = { ...even, endPins: "full", endPinWidth: inches(3) };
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
