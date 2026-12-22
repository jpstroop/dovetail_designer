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
import { JointScreen } from "../../../src/ui/wizard/JointScreen";
import { inches } from "../../support/makeDesign";
import { FieldsHost } from "../../support/harness";

function setUp() {
  const onDesign = vi.fn<(design: Design) => void>();
  render(
    <FieldsHost
      start={newDesign(inches(6), "in")}
      onDesign={onDesign}
      fields={(props) => <JointScreen {...props} />}
    />,
  );
  return (): Design | undefined => onDesign.mock.lastCall?.[0];
}

function value(name: string): string {
  return screen.getByRole<HTMLInputElement>("textbox", { name }).value;
}

function texts(): ReadonlyArray<string> {
  return screen
    .queryAllByRole("textbox")
    .map((box) => document.querySelector(`label[for="${box.id}"]`)?.textContent ?? "");
}

describe("JointScreen", () => {
  it("offers each joint type with what it looks like, a through joint taking just the proud", () => {
    setUp();
    const types = within(screen.getByRole("group", { name: "Joint type" }));
    expect(types.getAllByRole("radio")).toHaveLength(5);
    screen.getByRole("radio", { name: /^Half-blind\s*a lap on the pin board/ });
    expect(texts()).toEqual(["Proud"]);
  });

  it("shows only the chosen type's sizes, in place", () => {
    const last = setUp();
    fireEvent.click(screen.getByRole("radio", { name: /^Half-blind/ }));
    expect(last()?.joint.type).toBe("half_blind");
    expect(texts()).toEqual(["Lap"]);
    fireEvent.click(screen.getByRole("radio", { name: /^Secret mitered/ }));
    expect(texts()).toEqual(["Lap", "Edge to first pin"]);
    fireEvent.click(screen.getByRole("radio", { name: /^Mitered half-blind/ }));
    expect(texts()).toEqual([]);
    fireEvent.click(screen.getByRole("radio", { name: /^Mitered\s*a through/ }));
    screen.getByRole("radiogroup", { name: "Mitered corners" });
    screen.getByRole("radiogroup", { name: "Miter style" });
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("asks for the units before the joint type", () => {
    setUp();
    const units = screen.getByRole("radiogroup", { name: "Units" });
    const type = screen.getByRole("group", { name: "Joint type" });
    expect(units.compareDocumentPosition(type) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("turns the lengths and suggestions shown over to the units chosen, changing none", () => {
    const last = setUp();
    fireEvent.change(screen.getByRole("textbox", { name: "Proud" }), {
      target: { value: "1/16" },
    });
    fireEvent.blur(screen.getByRole("textbox", { name: "Proud" }));
    expect([value("Proud"), value("Chamfer")]).toEqual(['1/16"', '1/32"']);
    const before = last();
    fireEvent.click(screen.getByRole("radio", { name: "Millimeters" }));
    expect([value("Proud"), value("Chamfer")]).toEqual(["1.6 mm", "0.7 mm"]);
    expect(last()).toEqual({ ...before, units: "mm" });
    fireEvent.click(screen.getByRole("radio", { name: /^Secret mitered/ }));
    expect(value("Lap")).toBe("6.3 mm");
    expect(value("Edge to first pin")).toMatch(/ mm$/);
    fireEvent.click(screen.getByRole("radio", { name: "Inches" }));
    expect(value("Lap")).toBe('1/4"');
    expect(value("Edge to first pin")).toMatch(/"$/);
  });

  it("keeps each screen's choice when two share a page", () => {
    const start = newDesign(inches(6), "in");
    render(
      <>
        <FieldsHost
          start={start}
          onDesign={vi.fn()}
          fields={(props) => <JointScreen {...props} />}
        />
        <FieldsHost
          start={start}
          onDesign={vi.fn()}
          fields={(props) => <JointScreen {...props} />}
        />
      </>,
    );
    const [first, second] = screen.getAllByRole("group", { name: "Joint type" });
    if (first === undefined || second === undefined) {
      throw new Error("two joint type groups expected");
    }
    fireEvent.click(within(first).getByRole("radio", { name: /^Half-blind/ }));
    fireEvent.click(within(second).getByRole("radio", { name: /^Secret mitered/ }));
    expect(
      within(first).getByRole<HTMLInputElement>("radio", { name: /^Half-blind/ }).checked,
    ).toBe(true);
    expect(
      within(second).getByRole<HTMLInputElement>("radio", { name: /^Secret mitered/ }).checked,
    ).toBe(true);
  });

  it("shows the chamfer only while something stands proud", () => {
    const last = setUp();
    fireEvent.change(screen.getByRole("textbox", { name: "Proud" }), {
      target: { value: "1/16" },
    });
    expect(texts()).toEqual(["Proud", "Chamfer"]);
    fireEvent.change(screen.getByRole("textbox", { name: "Chamfer" }), {
      target: { value: "1/64" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Proud" }), { target: { value: "0" } });
    expect(texts()).toEqual(["Proud"]);
    expect(last()?.chamfer).toBeUndefined();
  });
});
