import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { afterEach } from "vitest";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { newDesign } from "../../../src/core/design/design";
import type { Question } from "../../../src/core/questions/question";
import { thicknessQuestion } from "../../../src/core/questions/sizeQuestions";
import { unitsQuestion } from "../../../src/core/questions/sizeQuestions";
import { widthQuestion } from "../../../src/core/questions/sizeQuestions";
import { woodQuestion } from "../../../src/core/questions/sizeQuestions";
import type { DesignFieldsProps } from "../../../src/ui/controls/designFieldsProps";
import { QuestionField } from "../../../src/ui/controls/QuestionField";
import { FieldsHost } from "../../support/harness";
import { inches } from "../../support/makeDesign";

afterEach(() => {
  vi.restoreAllMocks();
});

const START = newDesign(inches(6), "in");

function setUp(ask: (props: DesignFieldsProps) => Question, start: Design = START) {
  const onDesign = vi.fn<(design: Design) => void>();
  render(
    <FieldsHost
      start={start}
      onDesign={onDesign}
      fields={(props) => (
        <QuestionField
          question={ask(props)}
          units={props.design.units}
          evaluation={props.evaluation}
          onChange={props.onChange}
        />
      )}
    />,
  );
  return (): Design | undefined => onDesign.mock.lastCall?.[0];
}

describe("QuestionField", () => {
  it("asks a number in the design's units, with the problem at its field", () => {
    const last = setUp(({ design }) => widthQuestion(design));
    fireEvent.change(screen.getByRole("textbox", { name: "Width" }), { target: { value: "8" } });
    expect(last()?.width).toBeCloseTo(inches(8));
    fireEvent.change(screen.getByRole("textbox", { name: "Width" }), { target: { value: "0" } });
    expect(screen.getByRole("alert").textContent).toBe("Must be greater than zero");
  });

  it("goes back to a number's suggestion", () => {
    const start = { ...START, tailBoard: { thickness: 10 } };
    const last = setUp(
      ({ design, suggestions }) => thicknessQuestion(design, suggestions, "tail"),
      start,
    );
    fireEvent.click(screen.getByRole("button", { name: "Use the suggested tail board thickness" }));
    expect(last()?.tailBoard.thickness).toBeUndefined();
  });

  it("asks a choice as a row of buttons", () => {
    const last = setUp(({ design }) => unitsQuestion(design));
    fireEvent.click(screen.getByRole("radio", { name: "Millimeters" }));
    expect(last()?.units).toBe("mm");
  });

  it("asks a board's wood", () => {
    const last = setUp(({ design, suggestions }) => woodQuestion(design, suggestions, "tail"));
    fireEvent.change(screen.getByRole("combobox", { name: "Tail board wood" }), {
      target: { value: "oak" },
    });
    expect(last()?.tailBoard.species).toBe("oak");
  });

  it("asks yes or no as a check box", () => {
    const last = setUp(() => ({
      kind: "check",
      label: "Wide",
      checked: false,
      answer: (checked): Design => ({ ...START, width: checked ? 2 : 1 }),
    }));
    const box = screen.getByRole<HTMLInputElement>("checkbox", { name: "Wide" });
    expect(box.checked).toBe(false);
    fireEvent.click(box);
    expect(last()?.width).toBe(2);
  });

  it("offers an action as a button, disabled while it can't be done, picking at random", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.25);
    const act = vi.fn((random: number): Design => ({ ...START, width: random }));
    const last = setUp(() => ({ kind: "action", label: "Shuffle", enabled: true, act }));
    fireEvent.click(screen.getByRole("button", { name: "Shuffle" }));
    expect(act).toHaveBeenCalledWith(0.25);
    expect(last()?.width).toBe(0.25);
  });

  it("disables an action that can't be done", () => {
    setUp(() => ({ kind: "action", label: "Remove", enabled: false, act: (): Design => START }));
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Remove" }).disabled).toBe(true);
  });
});
