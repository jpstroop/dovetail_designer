import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { newDesign } from "../../../src/core/design/design";
import { inches } from "../../makeDesign";
import { Harness } from "./harness";

function setUp() {
  const onDesign = vi.fn<(design: Design) => void>();
  render(<Harness start={newDesign(inches(6), "in")} onDesign={onDesign} />);
  return (): Design | undefined => onDesign.mock.lastCall?.[0];
}

describe("JointControls", () => {
  it("sets a half-blind joint's lap", () => {
    const last = setUp();
    fireEvent.click(screen.getByRole("radio", { name: "Half-blind" }));
    expect(last()?.joint).toEqual({ type: "half_blind", lap: inches(3 / 16) });
    fireEvent.change(screen.getByRole("textbox", { name: "Lap" }), { target: { value: "1/4" } });
    expect(last()?.joint).toEqual({ type: "half_blind", lap: inches(1 / 4) });
    fireEvent.change(screen.getByRole("textbox", { name: "Lap" }), { target: { value: "1" } });
    expect(screen.getByRole("alert").textContent).toMatch(/must be thinner than the pin board/);
  });

  it("turns each miter on and off and sizes it", () => {
    const last = setUp();
    fireEvent.click(screen.getByRole("radio", { name: "Mitered" }));
    expect(last()?.joint).toEqual({ type: "mitered", bottom: inches(3 / 4) });
    fireEvent.click(screen.getByRole("checkbox", { name: "Miter the top corner" }));
    expect(last()?.joint).toEqual({ type: "mitered", bottom: inches(3 / 4), top: inches(3 / 4) });
    fireEvent.change(screen.getByRole("textbox", { name: "Top miter" }), {
      target: { value: "1/2" },
    });
    expect(last()?.joint).toEqual({ type: "mitered", bottom: inches(3 / 4), top: inches(1 / 2) });
    fireEvent.click(screen.getByRole("checkbox", { name: "Miter the bottom corner" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Miter the top corner" }));
    expect(last()?.joint).toEqual({ type: "mitered", bottom: undefined, top: undefined });
    expect(screen.getByRole("alert").textContent).toBe(
      "A mitered joint needs a top miter, a bottom miter or both",
    );
  });
});
