import { act } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import type { JSX } from "react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { useDialogOpen } from "../../../src/ui/dialog/useDialogOpen";

describe("useDialogOpen", () => {
  it.each([true, false])("starts as asked, %s, and has changed the page once set", (initially) => {
    let set: ((open: boolean) => void) | undefined;
    function Shown(): JSX.Element {
      const [open, setOpen] = useDialogOpen(initially);
      return (
        <p
          ref={() => {
            set = setOpen;
          }}
        >
          {open ? "Open" : "Closed"}
        </p>
      );
    }
    render(<Shown />);
    screen.getByText(initially ? "Open" : "Closed");
    act(() => {
      set?.(!initially);
      expect(screen.getByRole("paragraph").textContent).toBe(initially ? "Closed" : "Open");
    });
  });
});
