import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../src/core/config";

const ROOT = join(import.meta.dirname, "../..");

function stylesheet(path: string): string {
  return readFileSync(join(ROOT, path), "utf8");
}

function pageRule(): string {
  const rule = /@page\s*\{([^}]*)\}/.exec(stylesheet("src/ui/print.css"));
  if (rule?.[1] === undefined) {
    throw new Error("No page rule in print.css.");
  }
  return rule[1];
}

function property(css: string, name: string): string | undefined {
  return new RegExp(`${name}:\\s*([^;]+);`).exec(css)?.[1];
}

describe("CONFIG.print", () => {
  it("matches the stylesheet's page rule: US letter, with the margin of the print settings", () => {
    const rule = pageRule();
    expect(rule).toMatch(/size:\s*letter;/);
    const margin = property(rule, "margin")?.replace(/in$/, "");
    expect(Number(margin) * CONFIG.inch).toBeCloseTo(CONFIG.print.margin, 9);
    expect(CONFIG.print.page.width).toBeCloseTo(8.5 * CONFIG.inch, 9);
    expect(CONFIG.print.page.height).toBeCloseTo(11 * CONFIG.inch, 9);
  });

  it("fits the drawing and its heading on a letter page within the margins", () => {
    const { page, margin, head, area, overlap } = CONFIG.print;
    expect(area.width).toBeCloseTo(page.width - 2 * margin, 9);
    expect(area.height + head).toBeLessThanOrEqual(page.height - 2 * margin);
    expect(overlap).toBeLessThan(Math.min(area.width, area.height));
  });

  it("prints in the stylesheet's colors", () => {
    const css = stylesheet("src/ui/colors.css");
    const { ink, label, guide, light } = CONFIG.print.colors;
    expect(property(css, "--print-ink")).toBe(ink);
    expect(property(css, "--figure-ink")).toBe(ink);
    expect(property(css, "--figure-light")).toBe(light);
    expect(property(css, "--print-label")).toBe(label);
    expect(property(css, "--print-guide")).toBe(guide);
  });

  it("prints text in the shared sans-serif", () => {
    const tokens = stylesheet("node_modules/dtaw-common/lib/tokens.css");
    expect(property(tokens, "--sans")).toBe(CONFIG.print.font);
  });
});
