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
    expect(ids({ "layout-type": "even" })).toEqual(["tails", "pin-width", "end-pins"]);
    expect(ids({ "layout-type": "random", "pin-width-min": "1/4", "end-pins": "full" })).toEqual([
      "tails",
      "seed",
      "pin-width-min",
      "pin-width-max",
      "variation",
      "end-pins",
    ]);
  });

  it("measures the pin width at the baseline, often a chisel's width", () => {
    const design = newDesign(inches(6), "in");
    const pin = layoutQuestions(design).find((item) => item.id === "pin-width");
    expect(pin?.prompt).toMatch(/^Pin width at the baseline/);
    expect(pin?.hint).toMatch(/^Measured at the baseline, .*; often your chisel’s width\.$/);
    expect(pin?.initial(design)).toBe("3/8");
    const thin: Design = { ...design, pinBoard: { thickness: inches(1 / 2) } };
    expect(pin?.initial(thin)).toBe("1/4");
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

  it("takes half or full end pins, or a custom width", () => {
    expect(drive(start, { "end-pins": "full" }).design.layout).toEqual({
      type: "even",
      endPins: "full",
    });
    expect(drive(start, { ...THIN, "end-pins": "half" }).design.layout).toEqual({
      type: "even",
      endPins: undefined,
    });
    expect(drive(start, { "end-pins": "full" }).asked).not.toContain("end-pin-width");
    const custom = drive(start, { "end-pins": "custom", "end-pin-width": "1/4" });
    expect(custom.asked).toContain("end-pin-width");
    expect(custom.design.layout).toEqual({
      type: "even",
      endPins: "custom",
      endPinWidth: inches(1 / 4),
    });
    const offered = drive(start, { "end-pins": "custom" });
    expect(offered.design.layout).toEqual({
      type: "even",
      endPins: "custom",
      endPinWidth: inches(3 / 16),
    });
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

  describe("for a secret mitered joint", () => {
    const secret: Design = {
      ...newDesign(inches(6), "in"),
      joint: { type: "secret_mitered", lap: inches(3 / 16) },
    };

    it("asks only the even layout's tails and pin width", () => {
      const asked = layoutQuestions({ ...secret, layout: { type: "even" } }).map(({ id }) => id);
      expect(asked).toEqual(["tails", "pin-width"]);
    });
  });

  describe("with half tails beside both miters", () => {
    const halves: Design = {
      ...newDesign(inches(6), "in"),
      joint: {
        type: "mitered",
        bottom: inches(3 / 4),
        top: inches(3 / 4),
        miterStyle: "half_tail",
      },
    };

    it("skips the end pins", () => {
      const asked = layoutQuestions({ ...halves, layout: { type: "even" } }).map(({ id }) => id);
      expect(asked).toEqual(["layout-type", "tails", "pin-width"]);
      const topOnly: Design = {
        ...halves,
        joint: { type: "mitered", top: inches(3 / 4), miterStyle: "half_tail" },
      };
      expect(layoutQuestions(topOnly).map(({ id }) => id)).toContain("end-pins");
    });

    it("gives a custom layout full pins beside the half tails and weighs the half tails", () => {
      const questions = layoutQuestions({
        ...halves,
        layout: { type: "custom", pinWidths: [5, 5] },
      });
      const tails = questions.find((item) => item.id === "custom-tails");
      const counted = tails?.apply(halves, "2");
      const pin = inches(3 / 8);
      expect(counted?.layout).toEqual({ type: "custom", pinWidths: [pin, pin, pin] });
      const custom = counted ?? halves;
      const all = layoutQuestions(custom);
      expect(all.find((item) => item.id === "custom-pin-0")?.prompt).toBe(
        "Pin 1 width at the baseline, its wide end",
      );
      const sizes = all.find((item) => item.id === "tail-sizes");
      const weighted = sizes?.apply(custom, "weighted") ?? custom;
      expect(weighted.layout).toMatchObject({ tailWeights: [0.5, 1, 1, 0.5] });
      const weights = layoutQuestions(weighted).filter((item) =>
        item.id.startsWith("custom-weight"),
      );
      expect(weights.map(({ prompt }) => prompt)).toEqual([
        "Tail 1 share (relative, the half tail at the bottom edge)",
        "Tail 2 share (relative)",
        "Tail 3 share (relative)",
        "Tail 4 share (relative, the half tail at the top edge)",
      ]);
      expect(weights[0]?.initial(weighted)).toBe("0.5");
    });
  });
});
