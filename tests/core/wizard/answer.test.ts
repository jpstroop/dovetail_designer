import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { newDesign } from "../../../src/core/design/design";
import type { NumberQuestion } from "../../../src/core/questions/question";
import { spacedQuestions } from "../../../src/core/questions/spacedQuestions";
import { thicknessQuestion } from "../../../src/core/questions/sizeQuestions";
import { widthQuestion } from "../../../src/core/questions/sizeQuestions";
import { answerNumber } from "../../../src/core/wizard/answer";
import { inches } from "../../support/makeDesign";
import { offered } from "../../support/offered";

const START = newDesign(inches(6), "in");

function tailsQuestion(design: Design): NumberQuestion {
  const { layout } = design;
  if (layout.type === "custom") {
    throw new Error("Expected a spaced layout.");
  }
  const [tails] = spacedQuestions(design, layout, offered(design));
  if (tails === undefined) {
    throw new Error("Expected the tails question.");
  }
  return tails.question;
}

describe("answerNumber", () => {
  it("takes text it can read in the design's units", () => {
    expect(answerNumber(widthQuestion(START), "8 1/2", "in")).toEqual({
      kind: "taken",
      design: { ...START, width: inches(8.5) },
    });
    expect(answerNumber(widthQuestion(START), "200", "mm")).toEqual({
      kind: "taken",
      design: { ...START, width: 200 },
    });
  });

  it("refuses text it can't read, saying what to enter", () => {
    expect(answerNumber(tailsQuestion(START), "2.5", "in")).toEqual({
      kind: "refused",
      message: "Enter a whole number",
    });
    expect(answerNumber(widthQuestion(START), "wide", "in")).toEqual({
      kind: "refused",
      message: 'Cannot read "wide" as a length; use forms like 0.75, 3⁄4 or 1-1⁄2',
    });
  });

  it("refuses an answer the design fails on at the question's field, as the app says it", () => {
    expect(answerNumber(widthQuestion(START), "0", "in")).toEqual({
      kind: "refused",
      message: "Must be greater than zero",
    });
  });

  it("keeps what the question shows for empty text: its value, or its suggestion", () => {
    expect(answerNumber(widthQuestion(START), "", "in")).toEqual({ kind: "taken", design: START });
    const set: Design = { ...START, tailBoard: { thickness: 10 } };
    expect(answerNumber(thicknessQuestion(set, offered(set), "tail"), " ", "in")).toEqual({
      kind: "taken",
      design: set,
    });
    expect(answerNumber(thicknessQuestion(START, offered(START), "tail"), "", "in")).toEqual({
      kind: "taken",
      design: { ...START, tailBoard: { ...START.tailBoard, thickness: undefined } },
    });
  });

  it("reads empty text when there is nothing to keep", () => {
    const blank: NumberQuestion = { ...widthQuestion(START), value: undefined };
    expect(answerNumber(blank, "", "in").kind).toBe("refused");
  });
});
