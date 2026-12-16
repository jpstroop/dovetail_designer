import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { newDesign } from "../../../src/core/design/design";
import type { Joint } from "../../../src/core/joint/joint";
import { boardQuestions } from "../../../src/core/questions/sizeQuestions";
import { proudQuestions } from "../../../src/core/questions/sizeQuestions";
import { sharedThicknessQuestion } from "../../../src/core/questions/sizeQuestions";
import { sizeQuestions } from "../../../src/core/questions/sizeQuestions";
import { slopeQuestion } from "../../../src/core/questions/sizeQuestions";
import { thicknessQuestion } from "../../../src/core/questions/sizeQuestions";
import { unitsQuestion } from "../../../src/core/questions/sizeQuestions";
import { widthQuestion } from "../../../src/core/questions/sizeQuestions";
import { woodQuestion } from "../../../src/core/questions/sizeQuestions";
import { inches } from "../../support/makeDesign";
import { labelsOf } from "../../support/offered";
import { offered } from "../../support/offered";

const START = newDesign(inches(6), "in");
const MITERED: Design = { ...START, joint: { type: "mitered_half_blind" } };

describe("unitsQuestion, widthQuestion and slopeQuestion", () => {
  it("choose the units, and set the width and slope", () => {
    const units = unitsQuestion(START);
    expect(units.chosen).toBe("in");
    expect(units.choices.map(({ value, label }) => `${value}: ${label}`)).toEqual([
      "in: Inches",
      "mm: Millimeters",
    ]);
    expect(units.choices[1]?.choose().units).toBe("mm");
    const width = widthQuestion(START);
    expect([width.label, width.quantity, width.value, width.suggested]).toEqual([
      "Width",
      "width",
      START.width,
      undefined,
    ]);
    expect(width.answer(100).width).toBe(100);
    const slope = slopeQuestion(START, offered(START));
    expect(slope.value).toBe(offered(START).slope);
    expect(slope.fields).toEqual(["slope"]);
    expect(slope.answer(8).slope).toBe(8);
  });
});

describe("proudQuestions", () => {
  it.each<Joint>([
    { type: "half_blind", lap: 5 },
    { type: "mitered_half_blind" },
    { type: "secret_mitered", lap: 5 },
  ])("asks nothing for a $type joint, where nothing stands proud", (joint) => {
    const design: Design = { ...START, joint };
    expect(proudQuestions(design, offered(design), "needsProud")).toEqual([]);
    const chamfered: Design = { ...design, chamfer: 1 };
    expect(proudQuestions(chamfered, offered(chamfered), "keptWhileSet")).toEqual([]);
  });

  it("asks the chamfer only while something stands proud when the chamfer needs a proud", () => {
    expect(labelsOf(proudQuestions(START, offered(START), "needsProud"))).toEqual(["Proud"]);
    const proud: Design = { ...START, proud: inches(1 / 16), chamfer: inches(1 / 32) };
    const [proudQuestion, chamfer] = proudQuestions(proud, offered(proud), "needsProud");
    expect(chamfer?.label).toBe("Chamfer");
    expect(chamfer?.suggested?.reset.chamfer).toBeUndefined();
    expect(chamfer?.answer(1).chamfer).toBe(1);
    expect(proudQuestion?.answer(0)).toEqual({ ...proud, proud: 0, chamfer: undefined });
    expect(proudQuestion?.answer(2).chamfer).toBe(inches(1 / 32));
  });

  it("keeps a chamfer that is set, whatever the proud, when it is kept while set", () => {
    const set: Design = { ...START, chamfer: inches(1 / 32) };
    const questions = proudQuestions(set, offered(set), "keptWhileSet");
    expect(labelsOf(questions)).toEqual(["Proud", "Chamfer"]);
    expect(questions[0]?.answer(0).chamfer).toBe(inches(1 / 32));
    expect(labelsOf(proudQuestions(START, offered(START), "keptWhileSet"))).toEqual(["Proud"]);
  });
});

describe("board questions", () => {
  it("set a board's thickness, or let it follow its suggestion", () => {
    const tail = thicknessQuestion(START, offered(START), "tail");
    expect(tail.label).toBe("Tail board thickness");
    expect(tail.fields).toEqual(["tail_board.thickness"]);
    expect(tail.answer(12).tailBoard.thickness).toBe(12);
    expect(tail.suggested?.suggestion).toBe(offered(START).thickness.tail);
    const set: Design = { ...START, pinBoard: { thickness: 12, species: "oak" } };
    expect(thicknessQuestion(set, offered(set), "pin").suggested?.reset.pinBoard).toEqual({
      thickness: undefined,
      species: "oak",
    });
  });

  it("set both boards to one thickness, taking the pin board's when only that is set", () => {
    const pinOnly: Design = { ...MITERED, pinBoard: { thickness: 15 } };
    const shared = sharedThicknessQuestion(pinOnly, offered(pinOnly));
    expect(shared.value).toBe(15);
    expect(shared.fields).toEqual(["tail_board.thickness", "pin_board.thickness"]);
    const both = shared.answer(16);
    expect([both.tailBoard.thickness, both.pinBoard.thickness]).toEqual([16, 16]);
    const reset = shared.suggested?.reset;
    expect([reset?.tailBoard.thickness, reset?.pinBoard.thickness]).toEqual([undefined, undefined]);
  });

  it("set a board's wood, the suggested wood leaving it to follow the suggestion", () => {
    const wood = woodQuestion(START, offered(START), "pin");
    expect([wood.label, wood.value, wood.suggestion]).toEqual([
      "Pin board wood",
      undefined,
      "walnut",
    ]);
    expect(wood.answer("cherry").pinBoard.species).toBe("cherry");
    expect(wood.answer("#112233").pinBoard.species).toBe("#112233");
    expect(wood.answer("walnut").pinBoard.species).toBeUndefined();
    expect(wood.answer(undefined).pinBoard.species).toBeUndefined();
  });

  it("ask one thickness for both boards of a joint with a miter", () => {
    expect(labelsOf(boardQuestions(START, offered(START)))).toEqual([
      "Tail board thickness",
      "Tail board wood",
      "Pin board thickness",
      "Pin board wood",
    ]);
    expect(labelsOf(boardQuestions(MITERED, offered(MITERED)))).toEqual([
      "Board thickness (both boards)",
      "Tail board wood",
      "Pin board wood",
    ]);
  });
});

describe("sizeQuestions", () => {
  it("asks the units, width, boards and slope, in order", () => {
    expect(labelsOf(sizeQuestions(MITERED, offered(MITERED)))).toEqual([
      "Units",
      "Width",
      "Board thickness (both boards)",
      "Tail board wood",
      "Pin board wood",
      "Slope",
    ]);
  });
});
