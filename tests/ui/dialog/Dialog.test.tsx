import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import type { JSX } from "react";
import { useRef } from "react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import type { DialogHint } from "../../../src/ui/dialog/Dialog";
import { Dialog } from "../../../src/ui/dialog/Dialog";

function Shown({
  title,
  hint,
  pressOutsideCloses,
}: {
  readonly title: string;
  readonly hint?: DialogHint | undefined;
  readonly pressOutsideCloses: boolean;
}): JSX.Element {
  const element = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          element.current?.showModal();
        }}
      >
        Open {title}
      </button>
      <Dialog
        ref={element}
        className="test"
        title={title}
        closeLabel="Done"
        hint={hint}
        pressOutsideCloses={pressOutsideCloses}
      >
        <p>Inside {title}</p>
      </Dialog>
    </>
  );
}

function open(title: string): void {
  fireEvent.click(screen.getByRole("button", { name: `Open ${title}` }));
}

function dialog(name: string): HTMLDialogElement {
  return screen.getByRole<HTMLDialogElement>("dialog", { name });
}

function description(element: HTMLElement): string | undefined {
  const id = element.getAttribute("aria-describedby");
  return id === null ? undefined : (document.getElementById(id)?.textContent ?? undefined);
}

describe("Dialog", () => {
  it("names and describes each of two dialogs on one page by its own heading and hint", () => {
    render(
      <>
        <Shown
          title="First"
          hint={{ text: "About the first", describes: true }}
          pressOutsideCloses
        />
        <Shown
          title="Second"
          hint={{ text: "About the second", describes: true }}
          pressOutsideCloses
        />
      </>,
    );
    open("First");
    open("Second");
    expect(dialog("First").className).toBe("dtaw-dialog test");
    expect(description(dialog("First"))).toBe("About the first");
    expect(description(dialog("Second"))).toBe("About the second");
  });

  it("shows a hint that doesn't describe the dialog, or none", () => {
    render(
      <>
        <Shown title="Noted" hint={{ text: "A note", describes: false }} pressOutsideCloses />
        <Shown title="Plain" pressOutsideCloses />
      </>,
    );
    open("Noted");
    open("Plain");
    screen.getByText("A note");
    expect(description(dialog("Noted"))).toBeUndefined();
    expect(description(dialog("Plain"))).toBeUndefined();
  });

  it("closes with its button, and on a press outside its panel when asked to", () => {
    render(<Shown title="First" pressOutsideCloses />);
    open("First");
    expect(dialog("First").open).toBe(true);
    fireEvent.click(screen.getByText("Inside First"));
    expect(dialog("First").open).toBe(true);
    const first = dialog("First");
    fireEvent.click(first);
    expect(first.open).toBe(false);
    open("First");
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(first.open).toBe(false);
  });

  it("keeps Escape to itself when opened from another dialog", () => {
    const onOuterCancel = vi.fn();
    render(
      <dialog open aria-label="Outer" onCancel={onOuterCancel}>
        <Shown title="Inner" pressOutsideCloses />
      </dialog>,
    );
    open("Inner");
    fireEvent(dialog("Inner"), new Event("cancel", { cancelable: true }));
    expect(onOuterCancel).not.toHaveBeenCalled();
    fireEvent(dialog("Outer"), new Event("cancel", { cancelable: true }));
    expect(onOuterCancel).toHaveBeenCalledOnce();
  });

  it("stays open on a press outside its panel unless asked to close", () => {
    render(<Shown title="First" pressOutsideCloses={false} />);
    open("First");
    fireEvent.click(dialog("First"));
    expect(dialog("First").open).toBe(true);
  });
});
