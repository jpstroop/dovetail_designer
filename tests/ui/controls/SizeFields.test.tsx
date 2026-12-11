import { fireEvent } from "@testing-library/react";
import type { JSX } from "react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { newDesign } from "../../../src/core/design/design";
import { ProudFields } from "../../../src/ui/controls/SizeFields";
import { SlopeField } from "../../../src/ui/controls/SizeFields";
import { UnitsField } from "../../../src/ui/controls/SizeFields";
import { WidthField } from "../../../src/ui/controls/SizeFields";
import type { DesignFieldsProps } from "../../../src/ui/controls/designFieldsProps";
import { inches } from "../../support/makeDesign";
import { FieldsHost } from "../../support/harness";

function setUp(fields: (props: DesignFieldsProps) => JSX.Element | null, start?: Design) {
  const onDesign = vi.fn<(design: Design) => void>();
  render(
    <FieldsHost start={start ?? newDesign(inches(6), "in")} onDesign={onDesign} fields={fields} />,
  );
  return (): Design | undefined => onDesign.mock.lastCall?.[0];
}

describe("size fields", () => {
  it("set the units, width and slope", () => {
    const last = setUp((props) => (
      <>
        <UnitsField {...props} />
        <WidthField {...props} />
        <SlopeField {...props} />
      </>
    ));
    fireEvent.click(screen.getByRole("radio", { name: "Millimeters" }));
    expect(last()?.units).toBe("mm");
    fireEvent.change(screen.getByRole("textbox", { name: "Width" }), { target: { value: "100" } });
    expect(last()?.width).toBe(100);
    fireEvent.change(screen.getByRole("textbox", { name: "Slope" }), { target: { value: "1:8" } });
    expect(last()?.slope).toBe(8);
  });
});

describe("ProudFields", () => {
  it("shows the chamfer while something stands proud, or while it is set", () => {
    const start = { ...newDesign(inches(6), "in"), chamfer: inches(1 / 32) };
    const last = setUp((props) => <ProudFields {...props} chamferRule="keptWhileSet" />, start);
    screen.getByRole("textbox", { name: "Chamfer" });
    fireEvent.change(screen.getByRole("textbox", { name: "Proud" }), {
      target: { value: "1/16" },
    });
    expect(last()?.proud).toBeCloseTo(inches(1 / 16));
    fireEvent.change(screen.getByRole("textbox", { name: "Proud" }), { target: { value: "0" } });
    expect(last()?.chamfer).toBeCloseTo(inches(1 / 32));
  });

  it("drops the chamfer with the proud when the chamfer needs one", () => {
    const last = setUp((props) => <ProudFields {...props} chamferRule="needsProud" />, {
      ...newDesign(inches(6), "in"),
      chamfer: inches(1 / 32),
    });
    expect(screen.queryByRole("textbox", { name: "Chamfer" })).toBeNull();
    fireEvent.change(screen.getByRole("textbox", { name: "Proud" }), {
      target: { value: "1/16" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Chamfer" }), {
      target: { value: "1/64" },
    });
    expect(last()?.chamfer).toBeCloseTo(inches(1 / 64));
    fireEvent.click(screen.getByRole("button", { name: "Use the suggested chamfer" }));
    expect(last()?.chamfer).toBeUndefined();
    fireEvent.change(screen.getByRole("textbox", { name: "Chamfer" }), {
      target: { value: "1/64" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Proud" }), { target: { value: "0" } });
    expect(last()?.chamfer).toBeUndefined();
    expect(screen.queryByRole("textbox", { name: "Chamfer" })).toBeNull();
  });

  it("shows nothing for a joint where nothing stands proud", () => {
    setUp((props) => <ProudFields {...props} chamferRule="keptWhileSet" />, {
      ...newDesign(inches(6), "in"),
      joint: { type: "mitered_half_blind" },
    });
    expect(screen.queryByRole("textbox")).toBeNull();
  });
});
