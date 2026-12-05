import { act } from "@testing-library/react";
import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import type { CornerScene } from "../../../src/ui/view3d/cornerScene";
import { CornerView } from "../../../src/ui/view3d/CornerView";
import { makeDesign } from "../../makeDesign";
import { fittedOf } from "../fitted";

const corner = fittedOf(makeDesign()).corner;

function fakeScene() {
  return { show: vi.fn(), setApart: vi.fn(), dispose: vi.fn() } satisfies CornerScene;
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
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Take apart" }).disabled).toBe(
      true,
    );
  });

  it("uses the real scene, which finds no WebGL here", () => {
    render(<CornerView corner={corner} />);
    expect(screen.getByText(/needs WebGL/)).toBeTruthy();
  });
});
