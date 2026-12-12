import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { newDesign } from "../../../src/core/design/design";
import { BoardFields } from "../../../src/ui/controls/BoardFields";
import { inches } from "../../support/makeDesign";
import { FieldsHost } from "../../support/harness";

describe("BoardFields", () => {
  it("sets each board's thickness and wood", () => {
    const onDesign = vi.fn<(design: Design) => void>();
    render(
      <FieldsHost
        start={newDesign(inches(6), "in")}
        onDesign={onDesign}
        fields={(props) => (
          <>
            <BoardFields role="tail" {...props} />
            <BoardFields role="pin" {...props} />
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
    screen.getByRole("textbox", { name: "Pin board thickness" });
    fireEvent.change(screen.getByRole("combobox", { name: "Pin board wood" }), {
      target: { value: "cherry" },
    });
    expect(onDesign.mock.lastCall?.[0].pinBoard.species).toBe("cherry");
    fireEvent.change(screen.getByRole("combobox", { name: "Pin board wood" }), {
      target: { value: "walnut" },
    });
    expect(onDesign.mock.lastCall?.[0].pinBoard.species).toBeUndefined();
  });
});
