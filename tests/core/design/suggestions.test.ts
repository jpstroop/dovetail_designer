import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { rounded } from "../../support/rounded";
import type { Design } from "../../../src/core/design/design";
import { suggestedTails } from "../../../src/core/design/suggestions";
import type { Suggestions } from "../../../src/core/design/suggestions";
import { suggestions } from "../../../src/core/design/suggestions";
import { evaluate } from "../../../src/core/evaluate";
import type { Joint } from "../../../src/core/joint/joint";
import type { Layout } from "../../../src/core/layout/layout";
import { halfTailJoint } from "../../support/makeDesign";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";

function suggested(design: Design): Suggestions {
  return suggestions(design, evaluate(design));
}

function withLayout(layout: Layout): Design {
  return makeDesign({ layout });
}

describe("suggestions", () => {
  it("offers the defaults and sizes from the rest of the design", () => {
    expect(rounded(suggested(makeDesign()))).toEqual(
      rounded({
        slope: 7,
        proud: 0,
        chamfer: 0,
        thickness: { tail: inches(0.75), pin: inches(0.75) },
        species: { tail: "ash", pin: "walnut" },
        lap: inches(0.1875),
        miter: { top: inches(0.75), bottom: inches(0.75) },
        edge: inches(0.35),
        tails: 4,
        pinWidth: inches(0.375),
        endPins: "half",
        endPinWidth: inches(0.25),
        ratio: 1.25,
        seed: 1,
        pinWidthMin: inches(1 / 8 + 1.5 / 7),
        pinWidthMax: inches(0.5625),
        variation: 0.5,
        tailWeight: 1,
        tailWeights: [],
      }),
    );
  });

  it("suggests a miter from the width the other one leaves", () => {
    const joint: Joint = { type: "mitered", bottom: inches(4), top: inches(1) };
    const result = suggested(makeDesign({ joint }));
    expect(result.miter.top).toBeCloseTo(inches(0.5), 9);
    expect(result.miter.bottom).toBeCloseTo(inches(0.75), 9);
    const topOnly = suggested(makeDesign({ joint: { type: "mitered", top: inches(5) } }));
    expect(topOnly.miter.top).toBeCloseTo(inches(0.75), 9);
    expect(topOnly.miter.bottom).toBeCloseTo(inches(0.25), 9);
    const bottomOnly = suggested(makeDesign({ joint: { type: "mitered", bottom: inches(5) } }));
    expect(bottomOnly.miter.bottom).toBeCloseTo(inches(0.75), 9);
    expect(bottomOnly.miter.top).toBeCloseTo(inches(0.25), 9);
    const halfBlind = suggested(
      makeDesign({ joint: { type: "mitered_half_blind", top: inches(5) } }),
    );
    expect(halfBlind.miter.bottom).toBeCloseTo(inches(0.25), 9);
    const butt = suggested(makeDesign({ joint: { type: "mitered_half_blind" } }));
    expect(butt.miter.top).toBeCloseTo(inches(0.75), 9);
    expect(butt.miter.bottom).toBeCloseTo(inches(0.75), 9);
  });

  it("makes a board's thickness follow the other's when the joint has a miter", () => {
    const tailSet: Design = {
      ...makeDesign({ joint: { type: "mitered_half_blind" }, tailThickness: 0.5 }),
      pinBoard: {},
    };
    expect(suggested(tailSet).thickness.pin).toBe(inches(0.5));
    expect(suggested(tailSet).thickness.tail).toBe(inches(0.75));
    const pinSet: Design = { ...tailSet, tailBoard: {}, pinBoard: { thickness: inches(0.625) } };
    expect(suggested(pinSet).thickness.tail).toBe(inches(0.625));
    const through: Design = { ...tailSet, joint: { type: "through" } };
    expect(suggested(through).thickness.pin).toBe(inches(0.75));
  });

  it("suggests nothing proud when the tails end in a miter", () => {
    const design: Design = makeDesign({ joint: { type: "mitered_half_blind" } });
    expect(suggested(design).proud).toBe(0);
    expect(suggested(design).chamfer).toBe(0);
  });

  it("suggests a secret mitered joint's lap, tails and edge to first pin from the board", () => {
    const joint: Joint = { type: "secret_mitered", lap: inches(0.25) };
    const even = { type: "even" } as const;
    const plain = suggested(makeDesign({ joint, layout: even }));
    expect(plain.lap).toBeCloseTo(inches(0.25), 9);
    expect(plain.tails).toBe(3);
    expect(plain.edge).toBeCloseTo(inches(0.5625), 9);
    const set = suggested(makeDesign({ joint: { ...joint, edge: inches(1.5) }, layout: even }));
    expect(set.tails).toBe(2);
    expect(set.edge).toBeCloseTo(inches(0.5625), 9);
    expect(suggested(makeDesign({ layout: even })).lap).toBeCloseTo(inches(0.1875), 9);
    const crowded = { type: "even", tails: 3, pinWidth: inches(2) } as const;
    expect(suggested(makeDesign({ joint, layout: crowded })).edge).toBe(0);
    const custom = { type: "custom", pinWidths: [inches(0.5), inches(0.5)] } as const;
    expect(suggested(makeDesign({ joint, layout: custom })).edge).toBeCloseTo(inches(0.5625), 9);
  });

  it("counts tails across the dovetailed width", () => {
    const joint: Joint = { type: "mitered", bottom: inches(1.5), top: inches(1.5) };
    expect(suggested(makeDesign({ joint })).tails).toBe(2);
  });

  it("counts each half tail as half a tail", () => {
    const joint: Joint = {
      type: "mitered",
      bottom: inches(0.75),
      top: inches(0.75),
      miterStyle: "half_tail",
    };
    expect(suggested(makeDesign({ joint })).tails).toBe(2);
    expect(suggested(makeDesign({ joint: { ...joint, miterStyle: undefined } })).tails).toBe(3);
  });

  it("suggests each custom tail's weight, a half for a half tail", () => {
    const joint: Joint = { type: "mitered", top: inches(0.75), miterStyle: "half_tail" };
    const design = makeDesign({ joint, layout: { type: "custom", pinWidths: [4, 4, 4] } });
    expect(suggested(design).tailWeights).toEqual([1, 1, 0.5]);
  });

  it("suggests pins half the pin board's thickness and half end pins, whatever is typed", () => {
    const result = suggested(withLayout({ type: "even", pinWidth: inches(1), endPins: "full" }));
    expect(result.pinWidth).toBeCloseTo(inches(0.375), 9);
    expect(result.endPins).toBe("half");
    expect(suggested(makeDesign({ pinThickness: 0.5 })).pinWidth).toBeCloseTo(inches(0.25), 9);
  });

  it.each<[Joint, "half" | "full"]>([
    [{ type: "through" }, "half"],
    [{ type: "half_blind", lap: inches(0.25) }, "full"],
    [{ type: "mitered", top: inches(0.75) }, "half"],
    [{ type: "mitered_half_blind" }, "full"],
  ])("suggests the joint's end pins, whatever is typed: %j", (joint, endPins) => {
    const pinWidth = inches(0.5);
    const result = suggested(makeDesign({ joint, layout: { type: "even", pinWidth } }));
    expect(result.endPins).toBe(endPins);
    expect(result.endPinWidth).toBeCloseTo(endPins === "full" ? pinWidth : pinWidth / 2, 9);
    const half = suggested(
      makeDesign({ joint, layout: { type: "even", pinWidth, endPins: "half" } }),
    );
    expect(half.endPins).toBe(endPins);
    expect(half.endPinWidth).toBeCloseTo(pinWidth / 2, 9);
  });

  it("suggests end pins as the choice makes them", () => {
    const full = suggested(withLayout({ type: "even", pinWidth: 10, endPins: "full" }));
    expect(full.endPinWidth).toBe(10);
    const custom = suggested(withLayout({ type: "even", endPins: "custom", endPinWidth: 7 }));
    expect(custom.endPinWidth).toBe(7);
    const random = suggested(
      withLayout({ type: "random", samePins: false, pinWidthMin: 6, pinWidthMax: 8 }),
    );
    expect(random.endPinWidth).toBe(3.5);
    expect(suggested(withLayout({ type: "custom", pinWidths: [4, 4] })).endPinWidth).toBeCloseTo(
      inches(0.1875),
      9,
    );
  });

  it("keeps a random range's suggestions on their sides of the given ends", () => {
    const joint: Joint = { type: "half_blind", lap: inches(0.5) };
    const narrow = makeDesign({
      joint,
      layout: { type: "random", samePins: false, pinWidthMax: 3 },
    });
    expect(suggested(narrow).pinWidthMin).toBe(3);
    expect(
      suggested(withLayout({ type: "random", samePins: false, pinWidthMin: 20 })).pinWidthMax,
    ).toBe(20);
  });

  it("suggests random pins no narrower than the joint allows", () => {
    const narrow = suggested(
      withLayout({ type: "random", samePins: false, pinWidthMin: 1, pinWidthMax: 2 }),
    );
    expect(narrow.endPinWidth).toBeCloseTo(inches(1 / 64 + 0.75 / 7), 9);
    const below = suggested(withLayout({ type: "random", samePins: false, pinWidthMax: 2 }));
    expect(below.pinWidthMin).toBeCloseTo(inches(1 / 64 + 1.5 / 7), 9);
    const lap: Joint = { type: "half_blind", lap: inches(0.125) };
    expect(
      suggested(makeDesign({ joint: lap, layout: { type: "random" } })).pinWidthMin,
    ).toBeCloseTo(inches(1 / 8 + 1.25 / 7), 9);
  });

  it("suggests a random pin width that keeps 1⁄8″ at the end on thin boards", () => {
    const thin = makeDesign({ pinThickness: 3 / 8, layout: { type: "random" } });
    expect(suggested(thin).pinWidth).toBeCloseTo(inches(1 / 8 + 0.75 / 7), 9);
    const thick = makeDesign({ layout: { type: "random" } });
    expect(suggested(thick).pinWidth).toBeCloseTo(inches(3 / 8), 9);
    const even = makeDesign({ pinThickness: 3 / 8, layout: { type: "even" } });
    expect(suggested(even).pinWidth).toBeCloseTo(inches(3 / 16), 9);
  });

  it("suggests a narrowest random pin that keeps 3 mm at the end of the tail board", () => {
    const metric = makeDesign({ units: "mm", layout: { type: "random" } });
    expect(suggested(metric).pinWidthMin).toBeCloseTo(3 + inches(1.5 / 7), 9);
  });

  it("suggests the chamfer that fits, whatever was given", () => {
    expect(suggested(makeDesign({ proud: 0.125 })).chamfer).toBeCloseTo(inches(1 / 16), 9);
    expect(suggested(makeDesign({ proud: 0.125, chamfer: 1 / 64 })).chamfer).toBeCloseTo(
      inches(1 / 16),
      9,
    );
  });

  it("suggests the chamfer that fits when the one given is too big", () => {
    const design = makeDesign({ proud: 0.125, chamfer: 0.25 });
    expect(evaluate(design).kind).toBe("failed");
    expect(suggested(design).chamfer).toBeCloseTo(inches(1 / 16), 9);
  });

  it("takes the chamfer from the design's evaluation when it fits", () => {
    const design = makeDesign({ proud: 0.125 });
    const evaluation = evaluate(design);
    if (evaluation.kind !== "fitted") {
      throw new Error("The design should fit.");
    }
    const given = { ...evaluation, suggestedChamfer: 1 };
    expect(suggestions(design, given).chamfer).toBe(1);
  });

  it("suggests no chamfer for a design that doesn't work", () => {
    const tooWide = makeDesign({ proud: 0.125, layout: { type: "even", pinWidth: inches(2) } });
    expect(suggested(tooWide).chamfer).toBeUndefined();
    const uneven = makeDesign({ proud: 0.125, joint: halfTailJoint(), tailThickness: 0.5 });
    expect(suggested(uneven).chamfer).toBeUndefined();
  });
});

describe("suggestedTails", () => {
  it("is the tail count suggested with the rest", () => {
    for (const design of [makeDesign(), makeDesign({ width: 12 }), makeDesign({ width: 2 })]) {
      expect(suggestedTails(design)).toBe(suggested(design).tails);
    }
  });
});
