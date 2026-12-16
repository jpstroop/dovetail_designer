import type { Markup } from "../../src/core/drawing/markup";
import { markupText } from "../../src/core/drawing/markup";

/**
 * Markup written out as text and read back as SVG elements, to compare with what the app draws
 * through `isEqualNode`.
 */
export function markupNodes(items: ReadonlyArray<Markup>): ReadonlyArray<Element> {
  const text = `<svg xmlns="http://www.w3.org/2000/svg">${items.map(markupText).join("")}</svg>`;
  return [...new DOMParser().parseFromString(text, "image/svg+xml").documentElement.children];
}

/** Whether elements drawn by the app are the same elements, attributes and text as `expected`. */
export function sameElements(
  drawn: ReadonlyArray<Element>,
  expected: ReadonlyArray<Element>,
): boolean {
  return (
    drawn.length === expected.length &&
    drawn.every((item, at) => item.isEqualNode(expected[at] ?? null))
  );
}
