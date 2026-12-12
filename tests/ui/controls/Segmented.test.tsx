import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { Segmented } from "../../../src/ui/controls/Segmented";

describe("Segmented", () => {
  it("is a radio group marking the value and reporting the option chosen", () => {
    const onChange = vi.fn();
    render(
      <Segmented
        label="Units"
        options={[
          { value: "in", label: "Inches" },
          { value: "mm", label: "Millimeters" },
        ]}
        value="in"
        onChange={onChange}
      />,
    );
    screen.getByRole("radiogroup", { name: "Units" });
    expect(screen.getByRole("radio", { name: "Inches" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("radio", { name: "Millimeters" }).getAttribute("aria-checked")).toBe(
      "false",
    );
    fireEvent.click(screen.getByRole("radio", { name: "Millimeters" }));
    expect(onChange).toHaveBeenCalledWith({ value: "mm", label: "Millimeters" });
  });
});
