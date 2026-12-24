import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { LabeledSegmented } from "../../../src/ui/controls/LabeledSegmented";

describe("LabeledSegmented", () => {
  it("shows its label with the choices, marking the value and reporting the choice made", () => {
    const onChange = vi.fn();
    render(
      <LabeledSegmented
        label="Units"
        choices={[
          { value: "in", label: "Inches" },
          { value: "mm", label: "Millimeters" },
        ]}
        value="in"
        onChange={onChange}
      />,
    );
    const label = screen.getByText("Units");
    expect(label.className).toBe("dtaw-label");
    expect(label.parentElement?.className).toBe("choice");
    expect(label.nextElementSibling).toBe(screen.getByRole("radiogroup", { name: "Units" }));
    expect(screen.getByRole("radio", { name: "Inches" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("radio", { name: "Millimeters" }).getAttribute("aria-checked")).toBe(
      "false",
    );
    fireEvent.click(screen.getByRole("radio", { name: "Millimeters" }));
    expect(onChange).toHaveBeenCalledWith({ value: "mm", label: "Millimeters" });
  });
});
