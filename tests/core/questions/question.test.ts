import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { newDesign } from "../../../src/core/design/design";
import { evaluate } from "../../../src/core/evaluate";
import type { NumberQuestion } from "../../../src/core/questions/question";
import { questionProblem } from "../../../src/core/questions/question";
import { inches } from "../../support/makeDesign";

const START = newDesign(inches(6), "in");

const SHARED: NumberQuestion = {
  kind: "number",
  label: "Board thickness (both boards)",
  quantity: "thickness",
  value: undefined,
  suggested: undefined,
  fields: ["tail_board.thickness", "pin_board.thickness"],
  answer: () => START,
};

describe("questionProblem", () => {
  it("gives the problem at any of the question's fields, made to start a sentence", () => {
    const thin = evaluate({ ...START, pinBoard: { thickness: 0 } });
    expect(questionProblem(SHARED, thin)).toBe("Must be greater than zero");
  });

  it("gives nothing for a design that works or fails elsewhere", () => {
    expect(questionProblem(SHARED, evaluate(START))).toBeUndefined();
    expect(questionProblem(SHARED, evaluate({ ...START, width: 0 }))).toBeUndefined();
  });
});
