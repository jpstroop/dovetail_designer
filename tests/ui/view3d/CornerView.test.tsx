import { act } from "@testing-library/react";
import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import type { Mock } from "vitest";
import type { CornerScene } from "../../../src/ui/view3d/cornerScene";
import { CornerView } from "../../../src/ui/view3d/CornerView";
import { makeDesign } from "../../support/makeDesign";
import { fittedOf } from "../../support/makeDesign";

const corner = fittedOf(makeDesign()).corner;

type FakeScene = { readonly [K in keyof CornerScene]: Mock<CornerScene[K]> };

function fakeScene(): FakeScene {
  return {
    show: vi.fn<CornerScene["show"]>(),
    setApart: vi.fn<CornerScene["setApart"]>(),
    setHidden: vi.fn<CornerScene["setHidden"]>(),
    resetView: vi.fn<CornerScene["resetView"]>(),
    dispose: vi.fn<CornerScene["dispose"]>(),
  };
}

describe("CornerView", () => {
  it("shows the corner in the scene, takes it apart and puts it together", () => {
    const scene = fakeScene();
    const create = vi.fn(() => scene);
    const { rerender, unmount } = render(<CornerView corner={corner} createScene={create} />);
    expect(create).toHaveBeenCalledWith(screen.getByLabelText(/^The corner in 3D/));
    expect(scene.show).toHaveBeenCalledWith(corner);
    expect(scene.setApart).toHaveBeenLastCalledWith(false);
    fireEvent.click(screen.getByRole("button", { name: "Take apart" }));
    expect(scene.setApart).toHaveBeenLastCalledWith(true);
    fireEvent.click(screen.getByRole("button", { name: "Put together" }));
    expect(scene.setApart).toHaveBeenLastCalledWith(false);
    const other = fittedOf(makeDesign({ width: 4 })).corner;
    rerender(<CornerView corner={other} createScene={create} />);
    expect(scene.show).toHaveBeenLastCalledWith(other);
    act(() => {
      unmount();
    });
    expect(scene.dispose).toHaveBeenCalled();
  });

  it("hides each board and shows it again, together or apart, across design changes", () => {
    const scene = fakeScene();
    const create = vi.fn(() => scene);
    const { rerender } = render(<CornerView corner={corner} createScene={create} />);
    expect(scene.setHidden).toHaveBeenCalledWith("pin", false);
    expect(scene.setHidden).toHaveBeenCalledWith("tail", false);
    const pin = screen.getByRole("button", { name: "Hide pin board" });
    const tail = screen.getByRole("button", { name: "Hide tail board" });
    expect(pin.getAttribute("aria-pressed")).toBe("false");
    expect(tail.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(pin);
    expect(pin.textContent).toBe("Show pin board");
    expect(pin.getAttribute("aria-pressed")).toBe("true");
    expect(scene.setHidden).toHaveBeenCalledWith("pin", true);
    scene.setHidden.mockClear();
    fireEvent.click(tail);
    expect(tail.textContent).toBe("Show tail board");
    expect(tail.getAttribute("aria-pressed")).toBe("true");
    expect(scene.setHidden).toHaveBeenCalledWith("pin", true);
    expect(scene.setHidden).toHaveBeenCalledWith("tail", true);
    fireEvent.click(screen.getByRole("button", { name: "Take apart" }));
    const other = fittedOf(makeDesign({ width: 4 })).corner;
    rerender(<CornerView corner={other} createScene={create} />);
    expect(screen.getByRole("button", { name: "Show pin board" })).toBe(pin);
    expect(screen.getByRole("button", { name: "Show tail board" })).toBe(tail);
    scene.setHidden.mockClear();
    fireEvent.click(pin);
    expect(pin.textContent).toBe("Hide pin board");
    expect(pin.getAttribute("aria-pressed")).toBe("false");
    expect(scene.setHidden).toHaveBeenCalledWith("pin", false);
    expect(scene.setHidden).toHaveBeenCalledWith("tail", true);
    fireEvent.click(tail);
    expect(tail.textContent).toBe("Hide tail board");
    expect(scene.setHidden).toHaveBeenLastCalledWith("tail", false);
  });

  it("resets the camera without touching the boards", () => {
    const scene = fakeScene();
    render(<CornerView corner={corner} createScene={() => scene} />);
    fireEvent.click(screen.getByRole("button", { name: "Take apart" }));
    fireEvent.click(screen.getByRole("button", { name: "Hide pin board" }));
    scene.setApart.mockClear();
    scene.setHidden.mockClear();
    scene.show.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Reset view" }));
    expect(scene.resetView).toHaveBeenCalledTimes(1);
    expect(scene.setApart).not.toHaveBeenCalled();
    expect(scene.setHidden).not.toHaveBeenCalled();
    expect(scene.show).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Put together" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Show pin board" })).toBeTruthy();
  });

  it("shows a problem with the design across the top of the view", () => {
    const { rerender } = render(
      <CornerView corner={corner} problem="Pins leave no room" createScene={() => undefined} />,
    );
    expect(screen.getByRole("alert").textContent).toBe("Pins leave no room");
    rerender(<CornerView corner={corner} problem={undefined} createScene={() => undefined} />);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("says so when the browser has no WebGL", () => {
    render(<CornerView corner={corner} createScene={() => undefined} />);
    expect(screen.getByText(/needs WebGL/)).toBeTruthy();
    for (const name of ["Take apart", "Hide pin board", "Hide tail board", "Reset view"]) {
      expect(screen.getByRole<HTMLButtonElement>("button", { name }).disabled).toBe(true);
    }
  });

  it("uses the real scene, which finds no WebGL here", () => {
    render(<CornerView corner={corner} />);
    expect(screen.getByText(/needs WebGL/)).toBeTruthy();
  });
});
