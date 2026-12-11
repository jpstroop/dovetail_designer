import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { UI } from "../../src/ui/uiConfig";

describe("UI", () => {
  it("fits the drawing and its heading on the page within the margins", () => {
    const { sheet, margin, head, area, overlap } = UI.print;
    expect(area.width).toBeCloseTo(sheet.width - 2 * margin, 9);
    expect(area.height + head).toBeLessThanOrEqual(sheet.height - 2 * margin);
    expect(overlap).toBeLessThan(Math.min(area.width, area.height));
  });
});
