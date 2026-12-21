import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { newDesign } from "../../../src/core/design/design";
import type { Layout } from "../../../src/core/layout/layout";
import type { SpacedLayout } from "../../../src/core/layout/layout";
import { LAYOUT_LABELS } from "../../../src/core/questions/layoutQuestions";
import { endPinQuestions } from "../../../src/core/questions/layoutQuestions";
import { layoutQuestions } from "../../../src/core/questions/layoutQuestions";
import { layoutTypeQuestion } from "../../../src/core/questions/layoutQuestions";
import type { Question } from "../../../src/core/questions/question";
import { halfTailJoint } from "../../support/makeDesign";
import { inches } from "../../support/makeDesign";
import { secretJoint } from "../../support/makeDesign";
import { labelsOf } from "../../support/offered";
import { offered } from "../../support/offered";

const START = newDesign(inches(6), "in");

function withLayout(layout: Layout, design: Design = START): Design {
  return { ...design, layout };
}

function endPinsOf(design: Design, layout: SpacedLayout): ReadonlyArray<Question> {
  return endPinQuestions(withLayout(layout, design), layout, offered(withLayout(layout, design)));
}

describe("layoutTypeQuestion", () => {
  it("offers each layout type, the default first, a custom one starting from suggested pins", () => {
    const question = layoutTypeQuestion(START);
    expect(question?.label).toBe("Layout type");
    expect(question?.chosen).toBe("even");
    expect(question?.choices.map(({ value, label }) => `${value}: ${label}`)).toEqual(
      Object.entries(LAYOUT_LABELS).map(([value, label]) => `${value}: ${label}`),
    );
    expect(LAYOUT_LABELS).toEqual({
      even: "Even",
      graduated: "Graduated",
      random: "Random",
      custom: "Custom",
    });
    expect(question?.choices[3]?.choose().layout.type).toBe("custom");
    expect(question?.choices[1]?.choose().layout).toEqual({
      type: "graduated",
      endPins: undefined,
    });
  });

  it("asks nothing for a joint that takes only the even layout", () => {
    expect(layoutTypeQuestion({ ...START, joint: secretJoint() })).toBeUndefined();
  });
});

describe("endPinQuestions", () => {
  it("chooses the end pins, a custom width starting where the choice was", () => {
    const [choice, ...rest] = endPinsOf(START, { type: "even" });
    expect(rest).toEqual([]);
    if (choice?.kind !== "choice") {
      throw new Error("Expected the end pin choice.");
    }
    expect(choice.label).toBe("End pins");
    expect(choice.chosen).toBe("half");
    expect(choice.choices.map(({ label }) => label)).toEqual(["Half", "Full", "Custom"]);
    expect(choice.choices[2]?.choose().layout).toEqual({
      type: "even",
      endPins: "custom",
      endPinWidth: offered(START).endPinWidth,
    });
    expect(choice.choices[1]?.choose().layout).toEqual({
      type: "even",
      endPins: "full",
      endPinWidth: undefined,
    });
    expect(choice.choices[0]?.choose().layout).toEqual({
      type: "even",
      endPins: undefined,
      endPinWidth: undefined,
    });
  });

  it.each([
    ["half-blind", { type: "half_blind", lap: inches(0.25) }],
    ["mitered half-blind", { type: "mitered_half_blind" }],
  ] as const)("starts a %s joint's end pins at Full, Half and Custom still offered", (_, joint) => {
    const design: Design = { ...START, joint };
    const [choice] = endPinsOf(design, { type: "even" });
    if (choice?.kind !== "choice") {
      throw new Error("Expected the end pin choice.");
    }
    expect(choice.chosen).toBe("full");
    expect(choice.choices.map(({ label }) => label)).toEqual(["Half", "Full", "Custom"]);
    expect(choice.choices.map(({ choose }) => choose().layout)).toEqual([
      { type: "even", endPins: "half", endPinWidth: undefined },
      { type: "even", endPins: undefined, endPinWidth: undefined },
      { type: "even", endPins: "custom", endPinWidth: offered(design).pinWidth },
    ]);
    const [half] = endPinsOf(design, { type: "even", endPins: "half" });
    expect(half?.kind === "choice" && half.chosen).toBe("half");
  });

  it("asks the width of custom end pins", () => {
    const layout: SpacedLayout = { type: "even", endPins: "custom", endPinWidth: 5 };
    const [, width] = endPinsOf(START, layout);
    if (width?.kind !== "number") {
      throw new Error("Expected the end pin width.");
    }
    expect([width.label, width.value, width.fields]).toEqual([
      "End pin width at baseline",
      5,
      ["layout.end_pin_width"],
    ]);
    expect(width.answer(6).layout).toEqual({ ...layout, endPinWidth: 6 });
  });

  it("asks nothing for a joint whose edges end in half tails", () => {
    expect(endPinsOf({ ...START, joint: halfTailJoint() }, { type: "even" })).toEqual([]);
  });
});

describe("layoutQuestions", () => {
  it("asks the layout type, a spaced layout's questions with their actions, then the end pins", () => {
    const random = withLayout({ type: "random" });
    expect(labelsOf(layoutQuestions(random, offered(random)))).toEqual([
      "Layout type",
      "Tails",
      "Seed",
      "[New seed]",
      "All pins the same width",
      "Pin width at baseline",
      "Variation",
      "End pins",
    ]);
    const ranged = withLayout({ type: "random", samePins: false });
    expect(labelsOf(layoutQuestions(ranged, offered(ranged)))).toEqual([
      "Layout type",
      "Tails",
      "Seed",
      "[New seed]",
      "All pins the same width",
      "Narrowest pin at baseline",
      "Widest pin at baseline",
      "Variation",
      "End pins",
    ]);
    const secret = { ...START, joint: secretJoint() };
    expect(labelsOf(layoutQuestions(secret, offered(secret)))).toEqual([
      "Tails",
      "Pin width at baseline",
    ]);
  });

  it("asks a custom layout's pins and weights, then offers its actions", () => {
    const custom = withLayout({ type: "custom", pinWidths: [5, 10, 5] });
    expect(labelsOf(layoutQuestions(custom, offered(custom)))).toEqual([
      "Layout type",
      "Pin 1, bottom edge",
      "Pin 2",
      "Pin 3, top edge",
      "Tail 1",
      "Tail 2",
      "[Add a tail]",
      "[Remove a tail]",
    ]);
  });
});
