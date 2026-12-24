import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { Help } from "../../../src/ui/help/Help";
import { pressEscape } from "../../support/pressEscape";

function dialog(): HTMLDialogElement {
  return screen.getByRole<HTMLDialogElement>("dialog", { hidden: true });
}

describe("Help", () => {
  it("opens with the Help button and closes with Close", () => {
    render(<Help />);
    expect(dialog().open).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Help" }));
    expect(screen.getByRole<HTMLDialogElement>("dialog", { name: "Help" }).open).toBe(true);
    expect(dialog().className).toBe("dtaw-dialog help");
    screen.getByRole("heading", { name: "Designing" });
    screen.getByRole("heading", { name: "Your designs" });
    screen.getByRole("heading", { name: "Printing" });
    screen.getByText(/^Save as saves a copy of the design/);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(dialog().open).toBe(false);
  });

  it("closes with Escape", () => {
    render(<Help />);
    fireEvent.click(screen.getByRole("button", { name: "Help" }));
    pressEscape(dialog());
    expect(dialog().open).toBe(false);
  });

  it("closes on a press outside its panel, but not inside it", () => {
    render(<Help />);
    fireEvent.click(screen.getByRole("button", { name: "Help" }));
    fireEvent.click(screen.getByRole("heading", { name: "Views" }));
    expect(dialog().open).toBe(true);
    fireEvent.click(dialog());
    expect(dialog().open).toBe(false);
  });
});
