import { readFileSync } from "node:fs";
import { dirname } from "node:path";
import { resolve } from "node:path";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { designFileName } from "../../src/core/index";
import { evaluate } from "../../src/core/index";
import { layoutFigure } from "../../src/core/index";
import { layoutSvg } from "../../src/core/index";
import { MARKING_LABELS } from "../../src/core/index";
import { MARKINGS } from "../../src/core/index";
import { newDesign } from "../../src/core/index";
import { parseDocument } from "../../src/core/index";
import { printPages } from "../../src/core/index";
import { printTitle } from "../../src/core/index";
import { screenQuestions } from "../../src/core/index";
import { serializeDocument } from "../../src/core/index";
import { suggestions } from "../../src/core/index";
import { WIZARD_SCREENS } from "../../src/core/index";

const ROOT = resolve(import.meta.dirname, "../..");
const ENTRY = resolve(ROOT, "src/core/index.ts");
const IMPORT = /(?:\bfrom|\bimport\s*\(?)\s*["'`]([^"'`]+)["'`]/g;
const COMMENT = /\/\*[\s\S]*?\*\/|\/\/.*$/gm;
const PACKAGES: ReadonlyArray<string> = ["dtaw-common/core"];

function importsIn(text: string): ReadonlyArray<string> {
  return Array.from(text.replace(COMMENT, "").matchAll(IMPORT), (match) => match[1] ?? "");
}

function reachableImports(entry: string): ReadonlyArray<string> {
  const seen = new Set<string>([entry]);
  const pending = [entry];
  const found: Array<string> = [];
  for (let file = pending.pop(); file !== undefined; file = pending.pop()) {
    for (const source of importsIn(readFileSync(file, "utf8"))) {
      found.push(source);
      if (!source.startsWith(".")) continue;
      const target = `${resolve(dirname(file), source)}.ts`;
      if (seen.has(target)) continue;
      seen.add(target);
      pending.push(target);
    }
  }
  return found;
}

function coreConfig(): unknown {
  return JSON.parse(readFileSync(resolve(ROOT, "tsconfig.core.json"), "utf8"));
}

describe("the core entry point", () => {
  it("designs, checks, saves and draws a joint without the web app", () => {
    const design = newDesign(152.4, "in");
    const evaluation = evaluate(design);
    if (evaluation.kind !== "fitted") {
      throw new Error("Expected the new design to fit.");
    }
    const offered = suggestions(design, evaluation);
    expect(WIZARD_SCREENS.map((screen) => screenQuestions(screen, design, offered).length)).toEqual(
      [2, 7, 4, 0],
    );
    const saved = serializeDocument(design);
    expect(serializeDocument(parseDocument(saved))).toBe(saved);
    const figure = layoutFigure(evaluation, "dimensions");
    expect(layoutSvg(figure)).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    expect(printPages(figure, evaluation.summary.lines, "in").pages).toHaveLength(1);
  });

  it("names the files and the marking choices as the app does", () => {
    const design = newDesign(152.4, "in");
    expect(designFileName("Chest corners")).toBe("chest-corners.json");
    expect(printTitle(design)).toBe("through-even-6in-layout");
    expect(MARKINGS.map((marking) => MARKING_LABELS[marking])).toContain("Diagonal ruler");
  });

  it("finds static, type, re-exported, side-effect and dynamic imports", () => {
    const text = [
      'import { a } from "./a";',
      'import type { B } from "./b";',
      'export { c } from "./c";',
      'import "react";',
      "import 'three';",
      'const d = await import("../ui/d");',
      "const e = await import(`./e`);",
      "/** Measured from `start` to `end`. */",
      '// import { f } from "./f";',
    ].join("\n");
    expect(importsIn(text)).toEqual(["./a", "./b", "./c", "react", "three", "../ui/d", "./e"]);
  });

  it("imports nothing from React, three.js or the UI, and no package but dtaw-common/core", () => {
    const sources = reachableImports(ENTRY);
    expect(sources.length).toBeGreaterThan(0);
    expect(sources.filter((source) => !source.startsWith("."))).not.toHaveLength(0);
    expect(sources.every((source) => source.startsWith(".") || PACKAGES.includes(source))).toBe(
      true,
    );
    expect(sources.some((source) => source.includes("/ui/") || source.startsWith("../ui"))).toBe(
      false,
    );
  });

  it("is type checked without the DOM's types", () => {
    expect(coreConfig()).toMatchObject({
      compilerOptions: { lib: ["ES2022"], types: [] },
      include: ["src/core"],
    });
  });
});
