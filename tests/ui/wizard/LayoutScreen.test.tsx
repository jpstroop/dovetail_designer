import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { newDesign } from "../../../src/core/design/design";
import { LayoutScreen } from "../../../src/ui/wizard/LayoutScreen";
import { inches } from "../../support/makeDesign";
import { FieldsHost } from "../../support/harness";

describe("LayoutScreen", () => {
  it("draws the layout as it stands, or says why it doesn't work", () => {
    render(
      <FieldsHost
        start={newDesign(inches(6), "in")}
        onDesign={vi.fn()}
        fields={(props) => <LayoutScreen {...props} />}
      />,
    );
    expect(screen.getByRole("radiogroup", { name: "Layout type" })).toBeTruthy();
    expect(
      screen.getByRole("img", { name: "Layout of the tail board’s outside face" }),
    ).toBeTruthy();
    fireEvent.change(screen.getByRole("textbox", { name: "Tails" }), { target: { value: "30" } });
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.getByText(/^This design doesn’t work yet: Pins add up to/)).toBeTruthy();
  });
});
