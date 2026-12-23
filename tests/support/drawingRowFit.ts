import type { Page } from "@playwright/test";

/** How the layout drawing's heading and buttons share a row, in CSS pixels. */
export interface DrawingRowFit {
  /** The room left on the row by a heading that reads `title` and the buttons beside it. */
  readonly spare: number;
  /** Whether the buttons sit to the right of the heading that is shown, level with it. */
  readonly beside: boolean;
}

/**
 * Measures the layout drawing's heading and buttons on the page as it is now, and the room its row
 * would have to spare were the heading to read `title`.
 */
export function drawingRowFit(page: Page, title: string): Promise<DrawingRowFit> {
  return page.evaluate((text) => {
    const panel = document.querySelector(".drawing");
    const heading = panel?.querySelector("h2") ?? null;
    const tools = panel?.querySelector(".section-body > .actions") ?? null;
    if (panel === null || heading === null || tools === null) {
      throw new Error("The layout drawing's heading and buttons aren't laid out.");
    }
    const shown = heading.getBoundingClientRect();
    const middle = shown.top + shown.height / 2;
    const beside = Array.from(tools.children, (tool) => tool.getBoundingClientRect()).every(
      (box) => box.left > shown.left && Math.abs(box.top + box.height / 2 - middle) <= 1,
    );
    const toolsWidth = tools.getBoundingClientRect().width;
    const titled = document.createElement("h2");
    titled.className = heading.className;
    titled.style.setProperty("flex", "none");
    const toggle = document.createElement("button");
    toggle.className = "section-toggle";
    const chevron = heading.querySelector(".chevron");
    if (chevron !== null) toggle.append(chevron.cloneNode(true));
    toggle.append(text);
    titled.append(toggle);
    panel.append(titled);
    const titledWidth = titled.getBoundingClientRect().width;
    titled.remove();
    const style = getComputedStyle(panel);
    const room = panel.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    return { spare: room - titledWidth - parseFloat(style.columnGap) - toolsWidth, beside };
  }, title);
}
