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
    screen.getByRole("region", { name: "3D view" });
    screen.getByRole("region", { name: "Layout drawing" });
    screen.getByRole("heading", { name: "Pins and tails" });
    screen.getByRole("complementary", { name: "Controls" });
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
    screen.getByText("Nothing to show until the design works.");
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

  it("keeps the printed layout while the layout on screen is folded", () => {
    render(
      <Workspace
        design={START}
        shown={0}
        marking="dimensions"
        onChange={vi.fn()}
        onMarking={vi.fn()}
      />,
    );
    const drawing = screen.getByRole("region", { name: "Layout drawing" });
    fireEvent.click(within(drawing).getByRole("button", { name: "Layout" }));
    expect(within(drawing).queryByRole("img")).toBeNull();
    const printed = screen.getByRole("region", { name: "Printable layout" });
    expect(within(printed).getAllByRole("img").length).toBeGreaterThan(0);
  });
});
