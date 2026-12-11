import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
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

function texts(): ReadonlyArray<string> {
  return screen.queryAllByRole("textbox").map((box) => box.getAttribute("id") ?? "");
}

describe("JointScreen", () => {
  it("offers each joint type with what it looks like, a through joint taking just the proud", () => {
    setUp();
    expect(screen.getAllByRole("radio")).toHaveLength(5);
    expect(
      screen.getByRole("radio", { name: /^Half-blind\s*a lap on the pin board/ }),
    ).toBeTruthy();
    expect(texts()).toEqual(["proud"]);
  });

  it("shows only the chosen type's sizes, in place", () => {
    const last = setUp();
    fireEvent.click(screen.getByRole("radio", { name: /^Half-blind/ }));
    expect(last()?.joint.type).toBe("half_blind");
    expect(texts()).toEqual(["lap", "proud"]);
    fireEvent.click(screen.getByRole("radio", { name: /^Secret mitered/ }));
    expect(texts()).toEqual(["lap", "secret-edge"]);
    fireEvent.click(screen.getByRole("radio", { name: /^Mitered half-blind/ }));
    expect(texts()).toEqual([]);
    fireEvent.click(screen.getByRole("radio", { name: /^Mitered\s*a through/ }));
    expect(screen.getByRole("radiogroup", { name: "Mitered corners" })).toBeTruthy();
    expect(screen.getByRole("radiogroup", { name: "Miter style" })).toBeTruthy();
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("shows the chamfer only while something stands proud", () => {
    const last = setUp();
    fireEvent.change(screen.getByRole("textbox", { name: "Proud" }), {
      target: { value: "1/16" },
    });
    expect(texts()).toEqual(["proud", "chamfer"]);
    fireEvent.change(screen.getByRole("textbox", { name: "Chamfer" }), {
      target: { value: "1/64" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Proud" }), { target: { value: "0" } });
    expect(texts()).toEqual(["proud"]);
    expect(last()?.chamfer).toBeUndefined();
  });
});
