import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { ThemeToggle } from "../../../src/ui/theme/ThemeToggle";

describe("ThemeToggle", () => {
  it("offers the other theme", () => {
    const onChange = vi.fn();
    const { rerender } = render(<ThemeToggle theme="dark" onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Light mode" }));
    expect(onChange).toHaveBeenCalledWith("light");
    rerender(<ThemeToggle theme="light" onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Dark mode" }));
    expect(onChange).toHaveBeenLastCalledWith("dark");
  });
});
