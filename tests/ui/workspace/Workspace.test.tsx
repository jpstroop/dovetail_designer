import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { within } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { newDesign } from "../../../src/core/design/design";
import { START } from "../../../src/ui/state/designer";
import { Workspace } from "../../../src/ui/workspace/Workspace";
import { inches } from "../../support/makeDesign";

describe("Workspace", () => {
  it("shows the views of a design that works beside its controls", () => {
    render(
      <Workspace
        design={START}
        shown={0}
        marking="dimensions"
        onChange={vi.fn()}
        onMarking={vi.fn()}
      />,
    );
    expect(screen.getByRole("main").className).toBe("views");
    expect(screen.getByRole("region", { name: "3D view" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "Layout drawing" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Pins and tails" })).toBeTruthy();
    expect(screen.getByRole("complementary", { name: "Controls" })).toBeTruthy();
  });

  it("shows only the problem of a design that has never worked", () => {
    render(
      <Workspace
        design={newDesign(inches(0.25), "in")}
        shown={0}
        marking="dimensions"
        onChange={vi.fn()}
        onMarking={vi.fn()}
      />,
    );
    expect(screen.getByRole("main").className).toBe("views stale");
    expect(screen.getByText("Nothing to show until the design works.")).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toMatch(/^Pins add up to/);
  });

  it("passes changes to the design and the marking on", () => {
    const onChange = vi.fn();
    const onMarking = vi.fn();
    render(
      <Workspace
        design={START}
        shown={0}
        marking="dimensions"
        onChange={onChange}
        onMarking={onMarking}
      />,
    );
    const drawing = screen.getByRole("region", { name: "Layout drawing" });
    fireEvent.click(within(drawing).getByRole("radio", { name: "None" }));
    expect(onMarking).toHaveBeenCalledWith("none");
    const width = screen.getByRole("textbox", { name: "Width" });
    fireEvent.change(width, { target: { value: "8" } });
    fireEvent.blur(width);
    expect(onChange).toHaveBeenCalled();
  });
});
