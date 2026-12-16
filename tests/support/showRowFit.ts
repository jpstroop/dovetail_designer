import type { Page } from "@playwright/test";

/** Where the layout's Show label sits against its choices. */
export type ShowPlacement = "beside" | "above" | "overlapping";

/** How the layout drawing's Show label and choices are laid out, in CSS pixels. */
export interface ShowRowFit {
  /** Where the label sits against the choices. */
  readonly placement: ShowPlacement;
  /** Whether the label, a gap and the choices at their narrowest fit across the row. */
  readonly fitsBeside: boolean;
  /** How many rows the choices take. */
  readonly rows: number;
  /** How far the label's text reaches past its own box. */
  readonly clipped: number;
  /** How far the label or any choice reaches past the window's sides. */
  readonly outside: number;
}

/** Measures the layout drawing's Show label and choices on the page as it is now. */
export function showRowFit(page: Page): Promise<ShowRowFit> {
  return page.evaluate(() => {
    const row = document.querySelector(".drawing .choice");
    const label = row?.querySelector(".dtaw-label") ?? null;
    const choices = row?.querySelector<HTMLElement>(".dtaw-segmented") ?? null;
    if (row === null || label === null || choices === null) {
      throw new Error("The layout's Show choices aren't laid out.");
    }
    const named = label.getBoundingClientRect();
    const group = choices.getBoundingClientRect();
    const radios = Array.from(choices.querySelectorAll('[role="radio"]'), (radio) =>
      radio.getBoundingClientRect(),
    );
    choices.style.setProperty("flex", "none");
    choices.style.setProperty("width", "min-content");
    const narrowest = choices.getBoundingClientRect().width;
    choices.style.removeProperty("flex");
    choices.style.removeProperty("width");
    const middle = named.top + named.height / 2;
    const placement =
      named.right <= group.left && middle > group.top && middle < group.bottom
        ? "beside"
        : named.bottom <= group.top
          ? "above"
          : "overlapping";
    const boxes = [named, ...radios];
    return {
      placement,
      fitsBeside:
        named.width + parseFloat(getComputedStyle(row).columnGap) + narrowest <=
        row.getBoundingClientRect().width,
      rows: new Set(radios.map((box) => Math.round(box.top))).size,
      clipped: Math.max(0, label.scrollWidth - label.clientWidth),
      outside: Math.max(
        0,
        ...boxes.map((box) => -box.left),
        ...boxes.map((box) => box.right - innerWidth),
      ),
    };
  });
}
