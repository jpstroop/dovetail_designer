import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { within } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { newDesign } from "../../../src/core/design/design";
import { inches } from "../../support/makeDesign";
import { JointFields } from "../../../src/ui/controls/JointControls";
import { FieldsHost } from "../../support/harness";
import { Harness } from "../../support/harness";

function setUp(start: Design = newDesign(inches(6), "in")) {
  const onDesign = vi.fn<(design: Design) => void>();
  render(<Harness start={start} onDesign={onDesign} />);
  return (): Design | undefined => onDesign.mock.lastCall?.[0];
}

describe("MiterFields", () => {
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

  it("puts a half pin or a half tail beside the miters", () => {
    const last = setUp();
    expect(screen.queryByRole("radiogroup", { name: "Miter style" })).toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: "Mitered" }));
    expect(screen.getByRole("radio", { name: "Half-pin" }).getAttribute("aria-checked")).toBe(
      "true",
    );
    fireEvent.click(screen.getByRole("radio", { name: "Half-tail" }));
    expect(last()?.joint).toEqual({
      type: "mitered",
      bottom: inches(3 / 4),
      miterStyle: "half_tail",
    });
    expect(screen.getByRole("radio", { name: "Half-tail" }).getAttribute("aria-checked")).toBe(
      "true",
    );
    fireEvent.click(screen.getByRole("radio", { name: "Half-pin" }));
    expect(last()?.joint).toEqual({
      type: "mitered",
      bottom: inches(3 / 4),
      miterStyle: undefined,
    });
  });

  it("makes a mitered half-blind joint with butt ends, then sets each end on its own", () => {
    const last = setUp();
    fireEvent.click(screen.getByRole("radio", { name: "Mitered half-blind" }));
    expect(last()?.joint).toEqual({ type: "mitered_half_blind" });
    const top = screen.getByRole("radiogroup", { name: "Top end" });
    const bottom = screen.getByRole("radiogroup", { name: "Bottom end" });
    expect(within(top).getByRole("radio", { name: "Butt" }).getAttribute("aria-checked")).toBe(
      "true",
    );
    expect(screen.queryByRole("radiogroup", { name: "Miter style" })).toBeNull();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByRole("textbox", { name: "Top miter" })).toBeNull();
    screen.getByRole("radiogroup", { name: "End pins" });
    fireEvent.click(within(top).getByRole("radio", { name: "Half-pin miter" }));
    const topMiter = screen.getByRole<HTMLInputElement>("textbox", { name: "Top miter" });
    expect(topMiter.value).toBe("3⁄4″");
    fireEvent.click(within(bottom).getByRole("radio", { name: "Half-tail miter" }));
    expect(last()?.joint).toMatchObject({
      type: "mitered_half_blind",
      top: inches(3 / 4),
      bottomStyle: "half_tail",
    });
    screen.getByRole("textbox", { name: "Bottom miter" });
    fireEvent.change(topMiter, { target: { value: "1/2" } });
    fireEvent.click(within(top).getByRole("radio", { name: "Half-tail miter" }));
    expect(last()?.joint).toMatchObject({ top: inches(1 / 2), topStyle: "half_tail" });
    expect(screen.queryByRole("radiogroup", { name: "End pins" })).toBeNull();
    fireEvent.click(within(top).getByRole("radio", { name: "Butt" }));
    fireEvent.click(within(bottom).getByRole("radio", { name: "Butt" }));
    expect(screen.queryByRole("textbox", { name: "Top miter" })).toBeNull();
    expect(last()?.joint).toEqual({
      type: "mitered_half_blind",
      top: undefined,
      bottom: undefined,
      topStyle: undefined,
      bottomStyle: undefined,
    });
  });
});

describe("MiterFields with a choice of corners", () => {
  it("gives a mitered half-blind joint its two end choices, not corners", () => {
    const start: Design = { ...newDesign(inches(6), "in"), joint: { type: "mitered_half_blind" } };
    render(
      <FieldsHost
        start={start}
        onDesign={vi.fn()}
        fields={(props) => <JointFields {...props} miters="corners" />}
      />,
    );
    expect(screen.queryByRole("radiogroup", { name: "Mitered corners" })).toBeNull();
    screen.getByRole("radiogroup", { name: "Top end" });
    screen.getByRole("radiogroup", { name: "Bottom end" });
  });

  it("miters the bottom, the top or both, keeping widths set where they still apply", () => {
    const onDesign = vi.fn<(design: Design) => void>();
    const start: Design = { ...newDesign(inches(6), "in"), joint: { type: "mitered", bottom: 10 } };
    render(
      <FieldsHost
        start={start}
        onDesign={onDesign}
        fields={(props) => <JointFields {...props} miters="corners" />}
      />,
    );
    const last = (): Design | undefined => onDesign.mock.lastCall?.[0];
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.getByRole("radio", { name: "Bottom" }).getAttribute("aria-checked")).toBe("true");
    fireEvent.click(screen.getByRole("radio", { name: "Both" }));
    expect(last()?.joint).toMatchObject({ type: "mitered", bottom: 10 });
    screen.getByRole("textbox", { name: "Top miter" });
    fireEvent.click(screen.getByRole("radio", { name: "Top" }));
    expect(last()?.joint).toMatchObject({ bottom: undefined });
    expect(screen.queryByRole("textbox", { name: "Bottom miter" })).toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: "Bottom" }));
    expect(last()?.joint).toMatchObject({ top: undefined });
    expect(screen.getByRole("radio", { name: "Bottom" }).getAttribute("aria-checked")).toBe("true");
  });
});
