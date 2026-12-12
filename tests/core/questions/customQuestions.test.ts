import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { newDesign } from "../../../src/core/design/design";
import type { CustomLayout } from "../../../src/core/layout/layout";
import type { CustomQuestions } from "../../../src/core/questions/customQuestions";
import { customQuestions } from "../../../src/core/questions/customQuestions";
import { halfTailJoint } from "../../support/makeDesign";
import { inches } from "../../support/makeDesign";
import { labelsOf } from "../../support/offered";
import { offered } from "../../support/offered";

const START = newDesign(inches(6), "in");

function questionsOf(layout: CustomLayout, design: Design = START): CustomQuestions {
  const custom = { ...design, layout };
  return customQuestions(custom, layout, offered(custom));
}

describe("customQuestions", () => {
  it("asks each pin's width, naming the end pins, under its heading", () => {
    const { pins } = questionsOf({ type: "custom", pinWidths: [5, 10, 5] });
    expect(pins.heading).toBe("Pin widths at the baseline");
    expect(labelsOf(pins.questions)).toEqual(["Pin 1, bottom edge", "Pin 2", "Pin 3, top edge"]);
    const [first] = pins.questions;
    expect([first?.value, first?.quantity, first?.suggested, first?.fields]).toEqual([
      5,
      "pinWidth",
      undefined,
      ["layout.pin_widths.0"],
    ]);
    expect(first?.answer(6).layout).toEqual({ type: "custom", pinWidths: [6, 10, 5] });
  });

  it("asks each tail's weight, following its suggestion, and names half tails by their edge", () => {
    const layout: CustomLayout = { type: "custom", pinWidths: [10, 10] };
    const { weights, pins } = questionsOf(layout, { ...START, joint: halfTailJoint() });
    expect(weights.heading).toBe("Tail weights, bottom to top");
    expect(labelsOf(pins.questions)).toEqual(["Pin 1", "Pin 2"]);
    expect(labelsOf(weights.questions)).toEqual([
      "Tail 1, bottom edge",
      "Tail 2",
      "Tail 3, top edge",
    ]);
    const [half, full] = weights.questions;
    expect([half?.value, half?.suggested?.suggestion, half?.quantity]).toEqual([
      undefined,
      0.5,
      "tailWeight",
    ]);
    expect(full?.answer(2).layout).toEqual({ ...layout, tailWeights: [0.5, 2, 0.5] });
    expect(full?.suggested?.reset.layout).toEqual({ ...layout, tailWeights: undefined });
  });

  it("adds a tail at the top, and takes one away while more than one is left", () => {
    const { actions } = questionsOf({ type: "custom", pinWidths: [5, 10, 5] });
    const [add, remove] = actions;
    expect(labelsOf(actions)).toEqual(["[Add a tail]", "[Remove a tail]"]);
    expect(add?.enabled).toBe(true);
    expect(add?.act(0).layout).toEqual({
      type: "custom",
      pinWidths: [5, 10, offered(START).pinWidth, 5],
      tailWeights: undefined,
    });
    expect(remove?.enabled).toBe(true);
    expect(remove?.act(0).layout).toEqual({
      type: "custom",
      pinWidths: [5, 5],
      tailWeights: undefined,
    });
    expect(questionsOf({ type: "custom", pinWidths: [5, 5] }).actions[1]?.enabled).toBe(false);
  });
});
