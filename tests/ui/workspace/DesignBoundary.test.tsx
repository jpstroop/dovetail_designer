import type { JSX } from "react";
import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { afterEach } from "vitest";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { newDesign } from "../../../src/core/design/design";
import { DesignBoundary } from "../../../src/ui/workspace/DesignBoundary";

afterEach(() => {
  vi.restoreAllMocks();
});

const GOOD = newDesign(150, "mm");
const BAD = newDesign(100, "mm");

function Views({ design }: { readonly design: Design }): JSX.Element {
  if (design === BAD) {
    throw new RangeError("cannot show NaN as a length");
  }
  return <p>Views of the joint</p>;
}

describe("DesignBoundary", () => {
  it("shows its children while they render", () => {
    render(
      <DesignBoundary design={GOOD} onNew={vi.fn()}>
        <Views design={GOOD} />
      </DesignBoundary>,
    );
    expect(screen.getByText("Views of the joint")).toBeTruthy();
  });

  it("says why a design can't be shown, reports the error and offers a new design", () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const onNew = vi.fn();
    render(
      <DesignBoundary design={BAD} onNew={onNew}>
        <Views design={BAD} />
      </DesignBoundary>,
    );
    expect(screen.getByText("This design can’t be shown because of an error.")).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toBe("RangeError: cannot show NaN as a length");
    expect(screen.getByText("Open another design, or start a new one.")).toBeTruthy();
    expect(logged).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "New design" }));
    expect(onNew).toHaveBeenCalledOnce();
  });

  it("tries again for another design, and not for the same one", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { rerender } = render(
      <DesignBoundary design={BAD} onNew={vi.fn()}>
        <Views design={BAD} />
      </DesignBoundary>,
    );
    rerender(
      <DesignBoundary design={BAD} onNew={vi.fn()}>
        <Views design={GOOD} />
      </DesignBoundary>,
    );
    expect(screen.getByRole("alert")).toBeTruthy();
    rerender(
      <DesignBoundary design={GOOD} onNew={vi.fn()}>
        <Views design={GOOD} />
      </DesignBoundary>,
    );
    expect(screen.getByText("Views of the joint")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
