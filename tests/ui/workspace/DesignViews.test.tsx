import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { within } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import type { DesignerAction } from "../../../src/ui/state/designer";
import { designerStart } from "../../../src/ui/state/designer";
import { DesignViews } from "../../../src/ui/workspace/DesignViews";

describe("DesignViews", () => {
  it("shows the design's views and passes changes on as the designer's actions", () => {
    const dispatch = vi.fn<(action: DesignerAction) => void>();
    render(<DesignViews state={designerStart("light")} dispatch={dispatch} onNew={vi.fn()} />);
    const drawing = screen.getByRole("region", { name: "Layout drawing" });
    fireEvent.click(within(drawing).getByRole("radio", { name: "None" }));
    expect(dispatch).toHaveBeenLastCalledWith({ type: "marking", marking: "none" });
    const width = screen.getByRole("textbox", { name: "Width" });
    fireEvent.change(width, { target: { value: "8" } });
    fireEvent.blur(width);
    expect(dispatch.mock.lastCall?.[0]).toMatchObject({ type: "design", design: { width: 203.2 } });
  });
});
