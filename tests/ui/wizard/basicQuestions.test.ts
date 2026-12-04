import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { newDesign } from "../../../src/core/design/design";
import { BASIC_QUESTIONS } from "../../../src/ui/wizard/basicQuestions";
import type { Question } from "../../../src/ui/wizard/question";
import { startWizard } from "../../../src/ui/wizard/wizardState";
import { inches } from "../../makeDesign";
import { drive } from "./drive";

const design = newDesign(inches(6), "in");

function question(id: string): Question {
  const found = BASIC_QUESTIONS.find((item) => item.id === id);
  if (found === undefined) throw new Error(`no question ${id}`);
  return found;
}

describe("the basic questions", () => {
  it("names the woods for the screen and keeps their document keys", () => {
    const wood = question("tail-wood");
    const mahogany =
      wood.kind === "choice"
        ? wood.options.find((option) => option.value === "mahogany")
        : undefined;
    expect(mahogany?.label).toBe("Mahogany/Sapele");
    expect(wood.apply(design, "mahogany").tailBoard.species).toBe("mahogany");
  });

  it("sets units, boards and slope that differ from the suggestions", () => {
    const { design: made } = drive(startWizard(design), {
      units: "mm",
      width: "300",
      "tail-thickness": "12",
      "tail-wood": "cherry",
      "pin-wood": "color",
      "pin-color": "#3B5B7A",
      slope: "1:6",
    });
    expect(made.units).toBe("mm");
    expect(made.width).toBe(300);
    expect(made.tailBoard).toEqual({ thickness: 12, species: "cherry" });
    expect(made.pinBoard).toEqual({ thickness: undefined, species: "#3b5b7a" });
    expect(made.slope).toBe(6);
  });

  it("offers a board's own color, and the wood suggestion unsets the species", () => {
    const colored = { ...design, tailBoard: { species: "#abcdef" } };
    expect(question("tail-wood").initial(colored)).toBe("color");
    expect(question("tail-color").initial(colored)).toBe("#abcdef");
    expect(question("tail-color").applies?.(colored)).toBe(true);
    expect(question("tail-color").applies?.(design)).toBe(false);
    expect(question("tail-wood").apply(colored, "maple").tailBoard.species).toBeUndefined();
    expect(question("tail-wood").apply(design, "color").tailBoard.species).toBe("#ead7b0");
  });

  it("refuses a color that isn't # and six hex digits", () => {
    expect(() => question("pin-color").apply(design, "red")).toThrow(/six hex digits/);
  });
});
