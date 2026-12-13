import { readdirSync } from "node:fs";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { UI } from "../../src/ui/uiConfig";

const LETTER = { width: 8.5 * CONFIG.inch, height: 11 * CONFIG.inch };

function pageRule(): string {
  const css = readFileSync(join(import.meta.dirname, "../../src/ui/print.css"), "utf8");
  const rule = /@page\s*\{([^}]*)\}/.exec(css);
  if (rule?.[1] === undefined) {
    throw new Error("No page rule in print.css.");
  }
  return rule[1];
}

describe("UI", () => {
  it("matches the stylesheet's page rule: US letter, with the margin of the print settings", () => {
    const rule = pageRule();
    expect(rule).toMatch(/size:\s*letter;/);
    const margin = /margin:\s*([\d.]+)in;/.exec(rule)?.[1];
    expect(Number(margin) * CONFIG.inch).toBeCloseTo(UI.print.margin, 9);
  });

  it("fits the drawing and its heading on a letter page within the margins", () => {
    const { margin, head, area, overlap } = UI.print;
    expect(area.width).toBeCloseTo(LETTER.width - 2 * margin, 9);
    expect(area.height + head).toBeLessThanOrEqual(LETTER.height - 2 * margin);
    expect(overlap).toBeLessThan(Math.min(area.width, area.height));
  });

  it("is the phone width every stylesheet stacks the page at", () => {
    const folder = join(import.meta.dirname, "../../src/ui");
    const widths = readdirSync(folder)
      .filter((name) => name.endsWith(".css"))
      .flatMap((name) => [
        ...readFileSync(join(folder, name), "utf8").matchAll(/@media \((max-width: \d+px)\)/g),
      ])
      .map((match) => `(${match[1] ?? ""})`);
    expect(widths.length).toBeGreaterThan(1);
    expect(new Set(widths)).toEqual(new Set([UI.phone]));
  });
});
