import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { SpeciesField } from "../../../src/ui/controls/SpeciesField";

function select(): HTMLSelectElement {
  return screen.getByRole<HTMLSelectElement>("combobox", { name: "Wood" });
}

describe("SpeciesField", () => {
  it("picks a named wood, and leaves the suggestion unset", () => {
    const onChange = vi.fn();
    render(
      <SpeciesField
        id="wood"
        label="Wood"
        value={undefined}
        suggestion="maple"
        onChange={onChange}
      />,
    );
    expect(select().value).toBe("maple");
    expect(screen.getByRole("option", { name: "Purpleheart" })).toBeTruthy();
    expect(screen.getByRole<HTMLOptionElement>("option", { name: "Mahogany/Sapele" }).value).toBe(
      "mahogany",
    );
    fireEvent.change(select(), { target: { value: "cherry" } });
    expect(onChange).toHaveBeenLastCalledWith("cherry");
    fireEvent.change(select(), { target: { value: "maple" } });
    expect(onChange).toHaveBeenLastCalledWith(undefined);
    fireEvent.change(select(), { target: { value: "custom" } });
    expect(onChange).toHaveBeenLastCalledWith("#ead7b0");
  });

  it("picks a color of your own", () => {
    const onChange = vi.fn();
    render(
      <SpeciesField
        id="wood"
        label="Wood"
        value="#3B5B7A"
        suggestion="maple"
        onChange={onChange}
      />,
    );
    expect(select().value).toBe("custom");
    const color = screen.getByLabelText<HTMLInputElement>("Wood color");
    expect(color.value).toBe("#3b5b7a");
    fireEvent.change(color, { target: { value: "#112233" } });
    expect(onChange).toHaveBeenCalledWith("#112233");
  });
});
