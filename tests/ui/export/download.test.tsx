import { afterEach } from "vitest";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { newDesign } from "../../../src/core/design/design";
import { downloadText } from "../../../src/ui/export/download";
import { printTitle } from "../../../src/ui/export/download";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("file names", () => {
  it("names the printed page after the design", () => {
    const design = { ...newDesign(152.4, "in"), joint: { type: "half_blind", lap: 4 } } as const;
    expect(printTitle(design)).toBe("half-blind-even-6in-layout");
  });
});

describe("downloadText", () => {
  it("clicks a temporary link to a blob of the text, then frees the URL", async () => {
    const create = vi.fn<(blob: Blob) => string>(() => "blob:test");
    const revoke = vi.fn();
    Object.defineProperty(URL, "createObjectURL", { value: create, configurable: true });
    Object.defineProperty(URL, "revokeObjectURL", { value: revoke, configurable: true });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      expect(this.href).toBe("blob:test");
      expect(this.download).toBe("a.json");
    });
    downloadText("{}", "a.json", "application/json");
    expect(click).toHaveBeenCalled();
    expect(revoke).toHaveBeenCalledWith("blob:test");
    const blob = create.mock.calls[0]?.[0];
    expect(blob?.type).toBe("application/json");
    expect(await blob?.text()).toBe("{}");
  });
});
