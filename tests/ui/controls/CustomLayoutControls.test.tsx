import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { newDesign } from "../../../src/core/design/design";
import type { CustomLayout } from "../../../src/core/layout/layout";
import { inches } from "../../support/makeDesign";
import { Harness } from "../../support/harness";

const pins: CustomLayout = {
  type: "custom",
  pinWidths: [inches(1 / 4), inches(1 / 2), inches(1 / 4)],
};
const start: Design = { ...newDesign(inches(6), "in"), layout: pins };

function setUp(design: Design = start) {
  const onDesign = vi.fn<(design: Design) => void>();
  render(<Harness start={design} onDesign={onDesign} />);
  return (): Design | undefined => onDesign.mock.lastCall?.[0];
}

describe("CustomLayoutControls", () => {
  it("edits each pin and each tail's weight", () => {
    const last = setUp();
    expect(screen.getByRole("textbox", { name: "Pin 3, top edge" })).toBeTruthy();
    fireEvent.change(screen.getByRole("textbox", { name: "Pin 2" }), { target: { value: "3/8" } });
    expect(last()?.layout).toEqual({
      type: "custom",
      pinWidths: [inches(1 / 4), inches(3 / 8), inches(1 / 4)],
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Tail 2" }), { target: { value: "2" } });
    expect(last()?.layout).toMatchObject({ tailWeights: [1, 2] });
    fireEvent.click(screen.getByRole("button", { name: "Use the suggested tail 2" }));
    expect(last()?.layout).toMatchObject({ tailWeights: undefined });
  });

  it("adds and removes tails, keeping one", () => {
    const last = setUp();
    fireEvent.click(screen.getByRole("button", { name: "Add a tail" }));
    const added = last()?.layout;
    expect(added?.type === "custom" && added.pinWidths).toHaveLength(4);
    expect(screen.getAllByRole("textbox", { name: /^Tail \d/ })).toHaveLength(3);
    fireEvent.click(screen.getByRole("button", { name: "Remove a tail" }));
    fireEvent.click(screen.getByRole("button", { name: "Remove a tail" }));
    expect(screen.getAllByRole("textbox", { name: /^Tail \d/ })).toHaveLength(1);
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Remove a tail" }).disabled).toBe(
      true,
    );
  });

  it("shows problems with a pin, the pins and the weights", () => {
    setUp();
    fireEvent.change(screen.getByRole("textbox", { name: "Pin 2" }), { target: { value: "0" } });
    expect(screen.getByRole("alert").textContent).toBe("Must be greater than zero");
    const short: Design = { ...start, layout: { type: "custom", pinWidths: [inches(1 / 4)] } };
    const { unmount } = render(<Harness start={short} onDesign={vi.fn()} />);
    expect(screen.getAllByRole("alert").at(-1)?.textContent).toBe("Needs at least 2 pins");
    unmount();
    const uneven: Design = { ...start, layout: { ...pins, tailWeights: [1] } };
    render(<Harness start={uneven} onDesign={vi.fn()} />);
    expect(screen.getAllByRole("alert").at(-1)?.textContent).toBe(
      "Needs exactly one fewer entry than pin_widths",
    );
  });

  it("weighs half tails and names the edges they sit at", () => {
    const halves: Design = {
      ...start,
      joint: {
        type: "mitered",
        top: inches(3 / 4),
        bottom: inches(3 / 4),
        miterStyle: "half_tail",
      },
      layout: { type: "custom", pinWidths: [inches(1 / 2), inches(1 / 2)] },
    };
    const last = setUp(halves);
    expect(screen.getByRole("textbox", { name: "Pin 1" })).toBeTruthy();
    expect(screen.getByRole("textbox", { name: "Pin 2" })).toBeTruthy();
    expect(screen.getByRole("textbox", { name: "Tail 1, bottom edge" })).toBeTruthy();
    expect(screen.getByRole("textbox", { name: "Tail 3, top edge" })).toBeTruthy();
    fireEvent.change(screen.getByRole("textbox", { name: "Tail 3, top edge" }), {
      target: { value: "1" },
    });
    expect(last()?.layout).toMatchObject({ tailWeights: [0.5, 1, 1] });
    fireEvent.click(screen.getByRole("button", { name: "Add a tail" }));
    expect(last()?.layout).toMatchObject({
      pinWidths: [inches(1 / 2), inches(3 / 8), inches(1 / 2)],
      tailWeights: [0.5, 1, 1, 1],
    });
    fireEvent.click(screen.getByRole("button", { name: "Remove a tail" }));
    expect(last()?.layout).toMatchObject({ tailWeights: [0.5, 1, 1] });
    fireEvent.click(screen.getByRole("button", { name: "Use the suggested tail 3, top edge" }));
    expect(last()?.layout).toMatchObject({ tailWeights: undefined });
  });
});
