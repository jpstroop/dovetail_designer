import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { newDesign } from "../../../src/core/design/design";
import { layoutQuestions } from "../../../src/ui/wizard/layoutQuestions";
import { startWizard } from "../../../src/ui/wizard/wizardState";
import { inches } from "../../makeDesign";
import { drive } from "./drive";

const start = startWizard(newDesign(inches(6), "in"));

const THIN = { "pin-thickness": "1/2", "end-pins": "full" };

function ids(answers: Readonly<Record<string, string>>): ReadonlyArray<string> {
  return drive(start, { ...THIN, ...answers }).asked.slice(10, -1);
}

describe("the layout questions", () => {
  it("asks each layout's questions in order", () => {
    expect(ids({ "layout-type": "graduated" })).toEqual([
      "tails",
      "pin-width",
      "ratio",
      "end-pins",
    ]);
    expect(ids({ "layout-type": "london" })).toEqual(["pin-width", "tails", "end-pins"]);
    expect(ids({ "layout-type": "random", "pin-width-min": "1/4", "end-pins": "full" })).toEqual([
      "tails",
      "seed",
      "pin-width-min",
      "pin-width-max",
      "variation",
      "end-pins",
    ]);
  });

  it("names a London layout's pin by the chisel", () => {
    const [, pin] = layoutQuestions({ ...newDesign(inches(6), "in"), layout: { type: "london" } });
    expect(pin?.prompt).toMatch(/narrowest chisel/);
  });

  it("sets what differs from the suggestions", () => {
    expect(
      drive(start, { "layout-type": "graduated", tails: "3", "pin-width": "1/2", ratio: "1.5" })
        .design.layout,
    ).toEqual({ type: "graduated", tails: 3, pinWidth: inches(1 / 2), ratio: 1.5 });
    expect(
      drive(start, {
        ...THIN,
        "layout-type": "random",
        seed: "7",
        "pin-width-min": "1/4",
        "pin-width-max": "1/2",
        variation: "0.25",
      }).design.layout,
    ).toEqual({
      type: "random",
      seed: 7,
      pinWidthMin: inches(1 / 4),
      pinWidthMax: inches(1 / 2),
      variation: 0.25,
      endPins: "full",
    });
  });

  it("takes an end pin rule, or an exact width", () => {
    expect(drive(start, { "end-pins": "full" }).design.layout).toEqual({
      type: "even",
      endPins: "full",
    });
    expect(
      drive(start, { ...THIN, "layout-type": "london", "end-pins": "full" }).design.layout,
    ).toEqual({
      type: "london",
      endPins: undefined,
    });
    const exact = drive(start, { "end-pins": "exact", "end-pin-width": "1/4" });
    expect(exact.asked).toContain("end-pin-width");
    expect(exact.design.layout).toEqual({ type: "even", endPinWidth: inches(1 / 4) });
    const offered = drive(start, { "end-pins": "exact" });
    expect(offered.design.layout).toEqual({ type: "even", endPinWidth: inches(3 / 16) });
  });

  it("asks for every pin of a custom layout, and each tail's share when weighted", () => {
    const { design, asked } = drive(start, {
      "layout-type": "custom",
      "custom-tails": "2",
      "custom-pin-1": "1/2",
      "tail-sizes": "weighted",
      "custom-weight-1": "2",
    });
    expect(asked).toEqual(expect.arrayContaining(["custom-pin-2", "custom-weight-0"]));
    expect(design.layout).toEqual({
      type: "custom",
      pinWidths: [inches(3 / 16), inches(1 / 2), inches(3 / 16)],
      tailWeights: [1, 2],
    });
    const [, , bottom, , top] = layoutQuestions(design);
    expect(bottom?.prompt).toMatch(/\(bottom edge\)/);
    expect(top?.prompt).toMatch(/\(top edge\)/);
  });

  it("offers equal tails again for a weighted custom layout's sizes question", () => {
    const weighted = {
      ...newDesign(inches(6), "in"),
      layout: { type: "custom", pinWidths: [5, 5], tailWeights: [2] },
    } as const;
    const sizes = layoutQuestions(weighted).find((item) => item.id === "tail-sizes");
    expect(sizes?.initial(weighted)).toBe("weighted");
    expect(sizes?.apply(weighted, "equal").layout).toEqual({
      type: "custom",
      pinWidths: [5, 5],
      tailWeights: undefined,
    });
  });

  it("wants at least one custom tail", () => {
    const custom: Design = {
      ...newDesign(inches(6), "in"),
      layout: { type: "custom", pinWidths: [5, 5] },
    };
    const tails = layoutQuestions(custom).find((item) => item.id === "custom-tails");
    expect(() => tails?.apply(custom, "0")).toThrow(/at least 1/);
  });
});
