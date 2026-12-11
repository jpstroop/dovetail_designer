import { renderHook } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { usePrintTitle } from "../../../src/ui/export/usePrintTitle";
import { makeDesign } from "../../support/makeDesign";

describe("usePrintTitle", () => {
  it("titles the page after the design while it prints, and stops when unmounted", () => {
    document.title = "Dovetail Designer";
    const { rerender, unmount } = renderHook(
      ({ design }) => {
        usePrintTitle(design);
      },
      { initialProps: { design: makeDesign() } },
    );
    window.dispatchEvent(new Event("beforeprint"));
    expect(document.title).toBe("through-even-6in-layout");
    window.dispatchEvent(new Event("afterprint"));
    expect(document.title).toBe("Dovetail Designer");
    rerender({ design: makeDesign({ width: 8 }) });
    window.dispatchEvent(new Event("beforeprint"));
    expect(document.title).toBe("through-even-8in-layout");
    window.dispatchEvent(new Event("afterprint"));
    unmount();
    window.dispatchEvent(new Event("beforeprint"));
    expect(document.title).toBe("Dovetail Designer");
  });
});
