import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { rounded } from "../../support/rounded";
import type { Design } from "../../../src/core/design/design";
import { jointOfType } from "../../../src/core/design/suggestions";
import { layoutOfType } from "../../../src/core/design/suggestions";
import { suggestions } from "../../../src/core/design/suggestions";
import type { Joint } from "../../../src/core/joint/joint";
import type { Layout } from "../../../src/core/layout/layout";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";

function withLayout(layout: Layout): Design {
  return makeDesign({ layout });
}

describe("suggestions", () => {
  it("offers the defaults and sizes from the rest of the design", () => {
    expect(rounded(suggestions(makeDesign()))).toEqual(
      rounded({
        slope: 7,
        proud: 0,
        chamfer: 0,
        tailThickness: inches(0.75),
        tailSpecies: "ash",
        pinThickness: inches(0.75),
        pinSpecies: "walnut",
        lap: inches(0.1875),
        miterTop: inches(0.75),
        miterBottom: inches(0.75),
        edge: inches(0.35),
        tails: 4,
        pinWidth: inches(0.375),
        endPins: "half",
        endPinWidth: inches(0.25),
        ratio: 1.25,
        seed: 1,
        pinWidthMin: inches(0.1875),
        pinWidthMax: inches(0.5625),
        variation: 0.5,
        tailWeight: 1,
        tailWeights: [],
      }),
    );
  });

  it("suggests a miter from the width the other one leaves", () => {
    const joint: Joint = { type: "mitered", bottom: inches(4), top: inches(1) };
    const result = suggestions(makeDesign({ joint }));
    expect(result.miterTop).toBeCloseTo(inches(0.5), 9);
    expect(result.miterBottom).toBeCloseTo(inches(0.75), 9);
    const topOnly = suggestions(makeDesign({ joint: { type: "mitered", top: inches(5) } }));
    expect(topOnly.miterTop).toBeCloseTo(inches(0.75), 9);
    expect(topOnly.miterBottom).toBeCloseTo(inches(0.25), 9);
    const bottomOnly = suggestions(makeDesign({ joint: { type: "mitered", bottom: inches(5) } }));
    expect(bottomOnly.miterBottom).toBeCloseTo(inches(0.75), 9);
    expect(bottomOnly.miterTop).toBeCloseTo(inches(0.25), 9);
    const halfBlind = suggestions(
      makeDesign({ joint: { type: "mitered_half_blind", top: inches(5) } }),
    );
    expect(halfBlind.miterBottom).toBeCloseTo(inches(0.25), 9);
    const butt = suggestions(makeDesign({ joint: { type: "mitered_half_blind" } }));
    expect(butt.miterTop).toBeCloseTo(inches(0.75), 9);
    expect(butt.miterBottom).toBeCloseTo(inches(0.75), 9);
  });

  it("makes a board's thickness follow the other's when the joint has a miter", () => {
    const tailSet: Design = {
      ...makeDesign({ joint: { type: "mitered_half_blind" }, tailThickness: 0.5 }),
      pinBoard: {},
    };
    expect(suggestions(tailSet).pinThickness).toBe(inches(0.5));
    expect(suggestions(tailSet).tailThickness).toBe(inches(0.75));
    const pinSet: Design = { ...tailSet, tailBoard: {}, pinBoard: { thickness: inches(0.625) } };
    expect(suggestions(pinSet).tailThickness).toBe(inches(0.625));
    const through: Design = { ...tailSet, joint: { type: "through" } };
    expect(suggestions(through).pinThickness).toBe(inches(0.75));
  });

  it("suggests nothing proud when the tails end in a miter", () => {
    const design: Design = makeDesign({ joint: { type: "mitered_half_blind" } });
    expect(suggestions(design).proud).toBe(0);
    expect(suggestions(design).chamfer).toBe(0);
  });

  it("suggests a secret mitered joint's lap, tails and edge to first pin from the board", () => {
    const joint: Joint = { type: "secret_mitered", lap: inches(0.25) };
    const even = { type: "even" } as const;
    const plain = suggestions(makeDesign({ joint, layout: even }));
    expect(plain.lap).toBeCloseTo(inches(0.25), 9);
    expect(plain.tails).toBe(3);
    expect(plain.edge).toBeCloseTo(inches(0.5625), 9);
    const set = suggestions(makeDesign({ joint: { ...joint, edge: inches(1.5) }, layout: even }));
    expect(set.tails).toBe(2);
    expect(set.edge).toBeCloseTo(inches(0.5625), 9);
    expect(suggestions(makeDesign({ layout: even })).lap).toBeCloseTo(inches(0.1875), 9);
    const crowded = { type: "even", tails: 3, pinWidth: inches(2) } as const;
    expect(suggestions(makeDesign({ joint, layout: crowded })).edge).toBe(0);
    const custom = { type: "custom", pinWidths: [inches(0.5), inches(0.5)] } as const;
    expect(suggestions(makeDesign({ joint, layout: custom })).edge).toBeCloseTo(inches(0.5625), 9);
  });

  it("counts tails across the dovetailed width", () => {
    const joint: Joint = { type: "mitered", bottom: inches(1.5), top: inches(1.5) };
    expect(suggestions(makeDesign({ joint })).tails).toBe(2);
  });

  it("counts each half tail as half a tail", () => {
    const joint: Joint = {
      type: "mitered",
      bottom: inches(0.75),
      top: inches(0.75),
      miterStyle: "half_tail",
    };
    expect(suggestions(makeDesign({ joint })).tails).toBe(2);
    expect(suggestions(makeDesign({ joint: { ...joint, miterStyle: undefined } })).tails).toBe(3);
  });

  it("suggests each custom tail's weight, a half for a half tail", () => {
    const joint: Joint = { type: "mitered", top: inches(0.75), miterStyle: "half_tail" };
    const design = makeDesign({ joint, layout: { type: "custom", pinWidths: [4, 4, 4] } });
    expect(suggestions(design).tailWeights).toEqual([1, 1, 0.5]);
  });

  it("suggests pins half the pin board's thickness and half end pins, whatever is typed", () => {
    const result = suggestions(withLayout({ type: "even", pinWidth: inches(1), endPins: "full" }));
    expect(result.pinWidth).toBeCloseTo(inches(0.375), 9);
    expect(result.endPins).toBe("half");
    expect(suggestions(makeDesign({ pinThickness: 0.5 })).pinWidth).toBeCloseTo(inches(0.25), 9);
  });

  it("suggests end pins as the choice makes them", () => {
    const full = suggestions(withLayout({ type: "even", pinWidth: 10, endPins: "full" }));
    expect(full.endPinWidth).toBe(10);
    const custom = suggestions(withLayout({ type: "even", endPins: "custom", endPinWidth: 7 }));
    expect(custom.endPinWidth).toBe(7);
    const random = suggestions(withLayout({ type: "random", pinWidthMin: 4, pinWidthMax: 8 }));
    expect(random.endPinWidth).toBe(3);
    expect(suggestions(withLayout({ type: "custom", pinWidths: [4, 4] })).endPinWidth).toBeCloseTo(
      inches(0.1875),
      9,
    );
  });

  it("keeps a random range's suggestions on their sides of the given ends", () => {
    expect(suggestions(withLayout({ type: "random", pinWidthMax: 2 })).pinWidthMin).toBe(2);
    expect(suggestions(withLayout({ type: "random", pinWidthMin: 20 })).pinWidthMax).toBe(20);
  });

  it("suggests the chamfer that fits, whatever was given", () => {
    expect(suggestions(makeDesign({ proud: 0.125 })).chamfer).toBeCloseTo(inches(1 / 16), 9);
    expect(suggestions(makeDesign({ proud: 0.125, chamfer: 1 / 64 })).chamfer).toBeCloseTo(
      inches(1 / 16),
      9,
    );
  });

  it("suggests no chamfer for a design that doesn't work", () => {
    const tooWide = makeDesign({ proud: 0.125, layout: { type: "even", pinWidth: inches(2) } });
    expect(suggestions(tooWide).chamfer).toBeUndefined();
    const lap = makeDesign({ proud: 0.125, joint: { type: "half_blind", lap: inches(1) } });
    expect(suggestions(lap).chamfer).toBeUndefined();
  });
});

describe("jointOfType", () => {
  it("sets the sizes a joint needs to their suggestions", () => {
    const design = makeDesign();
    expect(jointOfType(design, "through")).toEqual({ type: "through" });
    expect(rounded(jointOfType(design, "half_blind"))).toEqual(
      rounded({
        type: "half_blind",
        lap: inches(0.1875),
      }),
    );
    expect(rounded(jointOfType(makeDesign({ width: 2 }), "mitered"))).toEqual(
      rounded({
        type: "mitered",
        bottom: inches(0.5),
      }),
    );
    expect(jointOfType(design, "mitered_half_blind")).toEqual({ type: "mitered_half_blind" });
    expect(rounded(jointOfType(design, "secret_mitered"))).toEqual(
      rounded({ type: "secret_mitered", lap: inches(0.25) }),
    );
  });
});

describe("layoutOfType", () => {
  it("leaves a spaced layout to its defaults", () => {
    expect(layoutOfType(makeDesign(), "graduated")).toEqual({ type: "graduated" });
  });

  it("gives a custom layout every pin", () => {
    const pin = inches(0.375);
    expect(layoutOfType(makeDesign(), "custom")).toEqual({
      type: "custom",
      pinWidths: [pin / 2, pin, pin, pin, pin / 2],
    });
  });

  it("makes a custom layout's pins beside half tails full pins", () => {
    const pin = inches(0.375);
    const joint: Joint = { type: "mitered", bottom: inches(0.75), miterStyle: "half_tail" };
    expect(layoutOfType(makeDesign({ joint }), "custom")).toEqual({
      type: "custom",
      pinWidths: [pin, pin, pin, pin / 2],
    });
    expect(layoutOfType(makeDesign({ width: 1 }), "custom")).toEqual({
      type: "custom",
      pinWidths: [pin / 2, pin / 2],
    });
  });
});
