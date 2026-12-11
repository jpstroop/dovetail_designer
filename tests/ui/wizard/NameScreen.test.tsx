import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { newDesign } from "../../../src/core/design/design";
import { NameScreen } from "../../../src/ui/wizard/NameScreen";
import type { Screen } from "../../../src/ui/wizard/wizardState";
import { inches } from "../../support/makeDesign";

describe("NameScreen", () => {
  it("offers the name selected, and sums up the choices with a way back to each", () => {
    const onName = vi.fn();
    const onGo = vi.fn<(screen: Screen) => void>();
    render(
      <NameScreen design={newDesign(inches(6), "in")} name="Box" onName={onName} onGo={onGo} />,
    );
    const field = screen.getByRole<HTMLInputElement>("textbox", { name: "Name" });
    expect(document.activeElement).toBe(field);
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 3]);
    fireEvent.change(field, { target: { value: "Chest" } });
    expect(onName).toHaveBeenCalledWith("Chest");
    expect(screen.getByText("Through")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Change joint" }));
    fireEvent.click(screen.getByRole("button", { name: "Change size" }));
    fireEvent.click(screen.getByRole("button", { name: "Change boards" }));
    fireEvent.click(screen.getByRole("button", { name: "Change layout" }));
    expect(onGo.mock.calls.map(([target]) => target)).toEqual(["joint", "size", "size", "layout"]);
  });
});
