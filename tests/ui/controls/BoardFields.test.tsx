import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { newDesign } from "../../../src/core/design/design";
import { evaluate } from "../../../src/core/evaluate";
import { BoardFields } from "../../../src/ui/controls/BoardFields";
import { BoardWoodField } from "../../../src/ui/controls/BoardFields";
import { SharedThicknessField } from "../../../src/ui/controls/BoardFields";
import { inches } from "../../support/makeDesign";
import { FieldsHost } from "../../support/harness";

const MITERED: Design = { ...newDesign(inches(6), "in"), joint: { type: "mitered_half_blind" } };

describe("BoardFields", () => {
  it("sets a board's thickness and wood, beside a board with just its wood", () => {
    const onDesign = vi.fn<(design: Design) => void>();
    render(
      <FieldsHost
        start={newDesign(inches(6), "in")}
        onDesign={onDesign}
        fields={(props) => (
          <>
            <BoardFields role="tail" {...props} />
            <BoardWoodField role="pin" {...props} />
          </>
        )}
      />,
    );
    fireEvent.change(screen.getByRole("textbox", { name: "Tail board thickness" }), {
      target: { value: "1/2" },
    });
    expect(onDesign.mock.lastCall?.[0].tailBoard.thickness).toBeCloseTo(inches(1 / 2));
    fireEvent.click(screen.getByRole("button", { name: "Use the suggested tail board thickness" }));
    expect(onDesign.mock.lastCall?.[0].tailBoard.thickness).toBeUndefined();
    expect(screen.queryByRole("textbox", { name: "Pin board thickness" })).toBeNull();
    fireEvent.change(screen.getByRole("combobox", { name: "Pin board wood" }), {
      target: { value: "cherry" },
    });
    expect(onDesign.mock.lastCall?.[0].pinBoard.species).toBe("cherry");
  });
});

describe("SharedThicknessField", () => {
  it("sets both boards to one thickness, or lets both follow the suggestion", () => {
    const onDesign = vi.fn<(design: Design) => void>();
    render(
      <FieldsHost
        start={MITERED}
        onDesign={onDesign}
        fields={(props) => <SharedThicknessField {...props} />}
      />,
    );
    const field = screen.getByRole("textbox", { name: "Board thickness (both boards)" });
    fireEvent.change(field, { target: { value: "5/8" } });
    const set = onDesign.mock.lastCall?.[0];
    expect(set?.tailBoard.thickness).toBeCloseTo(inches(5 / 8));
    expect(set?.pinBoard.thickness).toBeCloseTo(inches(5 / 8));
    fireEvent.click(screen.getByRole("button", { name: /^Use the suggested board thickness/ }));
    expect(onDesign.mock.lastCall?.[0].tailBoard.thickness).toBeUndefined();
    expect(onDesign.mock.lastCall?.[0].pinBoard.thickness).toBeUndefined();
  });

  it("takes the pin board's thickness when only that is set, and shows a problem with either", () => {
    const start: Design = { ...MITERED, pinBoard: { thickness: 0 } };
    const shown = (design: Design): void => {
      render(
        <FieldsHost
          start={design}
          onDesign={vi.fn()}
          fields={(props) => <SharedThicknessField {...props} />}
        />,
      );
    };
    expect(evaluate(start).kind).toBe("failed");
    shown(start);
    expect(
      screen.getByRole<HTMLInputElement>("textbox", { name: "Board thickness (both boards)" })
        .value,
    ).toBe("0″");
    expect(screen.getByRole("alert").textContent).toBe("Must be greater than zero");
  });
});
