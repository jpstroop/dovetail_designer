import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import type { Design } from "../../../src/core/design/design";
import { suggestions } from "../../../src/core/design/suggestions";
import { evaluate } from "../../../src/core/evaluate";
import type { SpacedLayout } from "../../../src/core/layout/layout";
import type { SpacedQuestion } from "../../../src/core/questions/spacedQuestions";
import { spacedQuestions } from "../../../src/core/questions/spacedQuestions";
import { makeDesign } from "../../support/makeDesign";

const design = makeDesign();
const suggested = suggestions(design, evaluate(design));

function questionsOf(layout: SpacedLayout): ReadonlyArray<SpacedQuestion> {
  return spacedQuestions({ ...design, layout }, layout, suggested);
}

function layoutOf(next: Design | undefined): Design["layout"] | undefined {
  return next?.layout;
}

describe("spacedQuestions", () => {
  it("asks each spaced layout's questions, the tails first", () => {
    const labels = (layout: SpacedLayout): ReadonlyArray<string> =>
      questionsOf(layout).map(({ key, question }) => `${key}: ${question.label}`);
    expect(labels({ type: "even" })).toEqual(["tails: Tails", "pin_width: Pin width at baseline"]);
    expect(labels({ type: "graduated" })).toEqual([
      "tails: Tails",
      "pin_width: Pin width at baseline",
      "ratio: Ratio",
    ]);
    expect(labels({ type: "random" })).toEqual([
      "tails: Tails",
      "seed: Seed",
      "pin_width: Pin width at baseline",
      "variation: Variation",
    ]);
    expect(labels({ type: "random", samePins: false })).toEqual([
      "tails: Tails",
      "seed: Seed",
      "pin_width_min: Narrowest pin at baseline",
      "pin_width_max: Widest pin at baseline",
      "variation: Variation",
    ]);
  });

  it("gives each question its value, suggestion, quantity and field", () => {
    const [tails, pinWidth] = questionsOf({ type: "even", tails: 4 });
    expect(tails?.question.value).toBe(4);
    expect(tails?.question.suggested?.suggestion).toBe(suggested.tails);
    expect(tails?.question.quantity).toBe("tails");
    expect(tails?.question.fields).toEqual(["layout.tails"]);
    expect(pinWidth?.question.value).toBeUndefined();
    expect(pinWidth?.question.suggested?.suggestion).toBe(suggested.pinWidth);
    expect(pinWidth?.question.quantity).toBe("pinWidth");
  });

  it("answers a question, or goes back to its suggestion, keeping the rest of the layout", () => {
    const layout: SpacedLayout = { type: "graduated", tails: 3, ratio: 1.5 };
    const [tails, , ratio] = questionsOf(layout);
    expect(layoutOf(tails?.question.answer(5))).toEqual({
      type: "graduated",
      tails: 5,
      ratio: 1.5,
    });
    expect(layoutOf(ratio?.question.suggested?.reset)).toEqual({
      type: "graduated",
      tails: 3,
      ratio: undefined,
    });
  });

  it("offers a new seed beside a random layout's seed, and nothing beside the rest", () => {
    const questions = questionsOf({ type: "random", seed: 5 });
    const seed = questions.find(({ key }) => key === "seed");
    expect(seed?.action?.label).toBe("New seed");
    expect(seed?.action?.enabled).toBe(true);
    expect(layoutOf(seed?.action?.act(0))).toEqual({ type: "random", seed: 6 });
    expect(layoutOf(questionsOf({ type: "random" })[1]?.action?.act(0))).toEqual({
      type: "random",
      seed: (suggested.seed + 1) % CONFIG.seeds,
    });
    expect(questions.filter(({ action }) => action !== undefined)).toHaveLength(1);
  });

  it("asks after a random layout's seed whether all its pins are the same width", () => {
    const same = questionsOf({ type: "random", seed: 5, pinWidth: 6 });
    const check = same.find(({ key }) => key === "seed")?.check;
    expect(check?.label).toBe("All pins the same width");
    expect(check?.checked).toBe(true);
    expect(layoutOf(check?.answer(false))).toEqual({
      type: "random",
      seed: 5,
      samePins: false,
      pinWidth: undefined,
    });
    const ranged = questionsOf({ type: "random", samePins: false, pinWidthMin: 4, pinWidthMax: 8 });
    const unchecked = ranged.find(({ key }) => key === "seed")?.check;
    expect(unchecked?.checked).toBe(false);
    expect(layoutOf(unchecked?.answer(true))).toEqual({
      type: "random",
      samePins: undefined,
      pinWidthMin: undefined,
      pinWidthMax: undefined,
    });
    expect(same.filter(({ check: asked }) => asked !== undefined)).toHaveLength(1);
    expect(questionsOf({ type: "even" }).every(({ check: asked }) => asked === undefined)).toBe(
      true,
    );
  });
});
