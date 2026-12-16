import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { newDesign } from "../../../src/core/design/design";
import { SizeScreen } from "../../../src/ui/wizard/SizeScreen";
import { inches } from "../../support/makeDesign";
import { FieldsHost } from "../../support/harness";

function labels(start: Design): ReadonlyArray<string> {
  render(
    <FieldsHost start={start} onDesign={vi.fn()} fields={(props) => <SizeScreen {...props} />} />,
  );
  return screen
    .getAllByRole("textbox")
    .map(
      (box) =>
        screen.getByText((_, element) => element?.getAttribute("for") === box.id).textContent,
    );
}

describe("SizeScreen", () => {
  it("asks for the width, each board's thickness and the slope", () => {
    expect(labels(newDesign(inches(6), "in"))).toEqual([
      "Width",
      "Tail board thickness",
      "Pin board thickness",
      "Slope",
    ]);
    expect(screen.queryByRole("radiogroup", { name: "Units" })).toBeNull();
    screen.getByRole("combobox", { name: "Tail board wood" });
    screen.getByRole("combobox", { name: "Pin board wood" });
  });

  it("asks for one thickness for both boards when the joint has a miter", () => {
    const mitered: Design = { ...newDesign(inches(6), "in"), joint: { type: "mitered", top: 10 } };
    expect(labels(mitered)).toEqual(["Width", "Board thickness (both boards)", "Slope"]);
    const shared = screen.getByRole("textbox", { name: "Board thickness (both boards)" });
    const tail = screen.getByRole("combobox", { name: "Tail board wood" });
    const pin = screen.getByRole("combobox", { name: "Pin board wood" });
    expect(shared.compareDocumentPosition(tail) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(tail.compareDocumentPosition(pin) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
