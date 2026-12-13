import { act } from "@testing-library/react";
import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import type { Mock } from "vitest";
import type { JSX } from "react";
import type { CornerScene } from "../../../src/ui/view3d/cornerScene";
import type { SceneFactory } from "../../../src/ui/view3d/cornerScene";
import { CornerView } from "../../../src/ui/view3d/CornerView";
import { SceneFactoryContext } from "../../../src/ui/view3d/sceneFactory";
import type { Corner } from "../../../src/core/geometry/corner";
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

function View({
  shown,
  create,
  problem,
}: {
  readonly shown: Corner;
  readonly create: SceneFactory;
  readonly problem?: string | undefined;
}): JSX.Element {
  return (
    <SceneFactoryContext value={create}>
      <CornerView corner={shown} problem={problem} />
    </SceneFactoryContext>
  );
}

describe("CornerView", () => {
  it("shows the corner in the scene, takes it apart and puts it together", () => {
    const scene = fakeScene();
    const create = vi.fn(() => scene);
    const { rerender, unmount } = render(<View shown={corner} create={create} />);
    expect(create).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledWith(screen.getByLabelText(/^The corner in 3D/));
    expect(scene.show).toHaveBeenCalledWith(corner);
    expect(scene.setApart).toHaveBeenLastCalledWith(false);
    fireEvent.click(screen.getByRole("button", { name: "Take apart" }));
    expect(scene.setApart).toHaveBeenLastCalledWith(true);
    fireEvent.click(screen.getByRole("button", { name: "Put together" }));
    expect(scene.setApart).toHaveBeenLastCalledWith(false);
    const other = fittedOf(makeDesign({ width: 4 })).corner;
    rerender(<View shown={other} create={create} />);
    expect(scene.show).toHaveBeenLastCalledWith(other);
    expect(create).toHaveBeenCalledTimes(1);
    expect(scene.dispose).not.toHaveBeenCalled();
    act(() => {
      unmount();
    });
    expect(scene.dispose).toHaveBeenCalledTimes(1);
  });

  it("lets go of the scene and makes another when the factory changes, keeping the boards", () => {
    const first = fakeScene();
    const second = fakeScene();
    const { rerender } = render(<View shown={corner} create={() => first} />);
    fireEvent.click(screen.getByRole("button", { name: "Take apart" }));
    fireEvent.click(screen.getByRole("button", { name: "Hide tail board" }));
    rerender(<View shown={corner} create={() => second} />);
    expect(first.dispose).toHaveBeenCalledTimes(1);
    expect(second.show).toHaveBeenCalledWith(corner);
    expect(second.setApart).toHaveBeenLastCalledWith(true);
    expect(second.setHidden).toHaveBeenCalledWith("tail", true);
    expect(second.setHidden).toHaveBeenCalledWith("pin", false);
    fireEvent.click(screen.getByRole("button", { name: "Reset view" }));
    expect(second.resetView).toHaveBeenCalledTimes(1);
    expect(first.resetView).not.toHaveBeenCalled();
  });

  it("hides each board and shows it again, together or apart, across design changes", () => {
    const scene = fakeScene();
    const create = vi.fn(() => scene);
    const { rerender } = render(<View shown={corner} create={create} />);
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
    rerender(<View shown={other} create={create} />);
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
    render(<View shown={corner} create={() => scene} />);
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
    screen.getByRole("button", { name: "Put together" });
    screen.getByRole("button", { name: "Show pin board" });
  });

  it("folds from its heading with its buttons, keeping the scene and the boards", () => {
    const scene = fakeScene();
    const create = vi.fn(() => scene);
    const { rerender } = render(<View shown={corner} create={create} />);
    const heading = screen.getByRole("button", { name: "3D view" });
    const canvas = screen.getByLabelText(/^The corner in 3D/);
    fireEvent.click(screen.getByRole("button", { name: "Take apart" }));
    expect(heading.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(heading);
    expect(heading.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("button", { name: "Put together" })).toBeNull();
    expect(canvas.closest("[hidden]")).not.toBeNull();
    const other = fittedOf(makeDesign({ width: 4 })).corner;
    rerender(<View shown={other} create={create} />);
    expect(scene.show).toHaveBeenLastCalledWith(other);
    fireEvent.click(heading);
    expect(screen.getByLabelText(/^The corner in 3D/)).toBe(canvas);
    expect(canvas.closest("[hidden]")).toBeNull();
    screen.getByRole("button", { name: "Put together" });
    expect(create).toHaveBeenCalledTimes(1);
    expect(scene.dispose).not.toHaveBeenCalled();
  });

  it("shows a problem with the design while folded, staying folded", () => {
    const { rerender } = render(<View shown={corner} create={() => undefined} />);
    const heading = screen.getByRole("button", { name: "3D view" });
    fireEvent.click(heading);
    rerender(<View shown={corner} problem="Pins leave no room" create={() => undefined} />);
    expect(heading.getAttribute("aria-expanded")).toBe("false");
    expect(screen.getByRole("alert").textContent).toBe("Pins leave no room");
  });

  it("shows a problem with the design across the top of the view", () => {
    const { rerender } = render(
      <View shown={corner} problem="Pins leave no room" create={() => undefined} />,
    );
    expect(screen.getByRole("alert").textContent).toBe("Pins leave no room");
    rerender(<View shown={corner} problem={undefined} create={() => undefined} />);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("says so when the browser has no WebGL", () => {
    render(<View shown={corner} create={() => undefined} />);
    screen.getByText(/needs WebGL/);
    for (const name of ["Take apart", "Hide pin board", "Hide tail board", "Reset view"]) {
      expect(screen.getByRole<HTMLButtonElement>("button", { name }).disabled).toBe(true);
    }
  });

  it("uses the real scene, which finds no WebGL here", () => {
    render(<CornerView corner={corner} />);
    screen.getByText(/needs WebGL/);
  });
});
