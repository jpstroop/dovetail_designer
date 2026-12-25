import type { Locator } from "@playwright/test";
import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";
import { test } from "@playwright/test";
import { cornerCanvas } from "../support/browser";
import { drawingToggle } from "../support/browser";
import { expectChanged } from "../support/browser";
import { expectSame } from "../support/browser";
import { openSample } from "../support/browser";
import { resize } from "../support/browser";
import { stableShot } from "../support/browser";

const WIDE_ORDER = [
  "3D view",
  "Layout",
  "Pins and tails",
  "Joint",
  "Size",
  "Boards",
  "Layout",
] as const;

const PHONE_ORDER = [
  "3D view",
  "Joint",
  "Size",
  "Boards",
  "Layout",
  "Layout drawing",
  "Pins and tails",
] as const;

/** The headings that fold the page's sections, in the order a screen reader meets them. */
function sectionToggles(page: Page): Locator {
  return page.getByRole("main").getByRole("heading", { level: 2 }).getByRole("button");
}

/** Expects the page's sections in `order`, and on a phone's screen, each below the one before. */
async function expectSections(page: Page, order: ReadonlyArray<string>): Promise<void> {
  await expect(sectionToggles(page)).toHaveText(order);
  if (order !== PHONE_ORDER) return;
  const tops = await sectionToggles(page).evaluateAll((toggles) =>
    toggles.map((toggle) => toggle.getBoundingClientRect().top),
  );
  expect(tops.every((top, index) => top > (tops[index - 1] ?? -Infinity))).toBe(true);
}

test.beforeEach(async ({ page }) => {
  await openSample(page);
});

test("puts the 3D view beside the controls, filling most of the height", async ({ page }) => {
  await resize(page, { width: 1440, height: 900 });
  const canvas = await cornerCanvas(page).boundingBox();
  const controls = await page.getByRole("complementary", { name: "Controls" }).boundingBox();
  expect(canvas?.height).toBeGreaterThan(550);
  expect(controls?.x).toBeGreaterThan((canvas?.x ?? 0) + (canvas?.width ?? 0));
});

test("shows the layout open, its heading above the fold, and folds it", async ({ page }) => {
  await resize(page, { width: 1440, height: 900 });
  await page.evaluate(() => {
    window.scrollTo(0, 0);
  });
  const heading = drawingToggle(page);
  const show = page.getByRole("radiogroup", { name: "Show" });
  await expect(heading).toHaveText("Layout");
  await expect(heading).toBeInViewport();
  await expect(heading).toHaveAttribute("aria-expanded", "true");
  await expect(show).toBeInViewport();
  await heading.click();
  await expect(heading).toHaveAttribute("aria-expanded", "false");
  await expect(show).toBeHidden();
  await heading.press("Enter");
  await expect(show).toBeVisible();
});

test("moves the sections without resetting them as the window crosses a phone's width", async ({
  page,
}) => {
  await resize(page, { width: 1280, height: 900 });
  await expectSections(page, WIDE_ORDER);
  const canvas = cornerCanvas(page);
  const start = await stableShot(canvas);
  await page.getByRole("button", { name: "Take apart" }).click();
  await expectChanged(canvas, start);
  const apart = await stableShot(canvas);
  const drawing = page.getByRole("img", { name: "Layout of the tail board’s outside face" });
  await page.getByRole("button", { name: "Zoom in" }).click();
  const zoomed = await drawing.getAttribute("viewBox");
  const boards = page.getByRole("button", { name: "Boards", exact: true });
  await boards.click();
  const width = page.getByRole("textbox", { name: "Width", exact: true });
  await width.fill("7 1/");
  for (const [size, order] of [
    [{ width: 390, height: 844 }, PHONE_ORDER],
    [{ width: 1280, height: 900 }, WIDE_ORDER],
  ] as const) {
    await resize(page, size);
    await expectSections(page, order);
    await expect(page.getByRole("button", { name: "Put together" })).toBeVisible();
    await expect(drawing).toHaveAttribute("viewBox", zoomed ?? "");
    await expect(boards).toHaveAttribute("aria-expanded", "false");
    await expect(width).toBeFocused();
    await expect(width).toHaveValue("7 1/");
  }
  await expectSame(canvas, apart);
});

test("keeps the controls beside the views or, without the room, below them", async ({ page }) => {
  const controls = page.getByRole("complementary", { name: "Controls" });
  const table = page.getByRole("region", { name: "Pins and tails" });
  for (const [width, beside] of [
    [1060, true],
    [1000, false],
    [601, false],
  ] as const) {
    await resize(page, { width, height: 900 });
    await expectSections(page, WIDE_ORDER);
    const [side, last] = [await controls.boundingBox(), await table.boundingBox()];
    if (side === null || last === null) {
      throw new Error("The controls and the table should both be shown");
    }
    expect(side.x >= last.x + last.width).toBe(beside);
    expect(side.y >= last.y + last.height).toBe(!beside);
  }
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("starts every section open, the drawing and the table below the controls", async ({
    page,
  }) => {
    await expectSections(page, PHONE_ORDER);
    for (const toggle of await sectionToggles(page).all()) {
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
    }
  });
});

test("collapses and expands a section of the controls", async ({ page }) => {
  const controls = page.getByRole("complementary", { name: "Controls" });
  const boards = controls.getByRole("button", { name: "Boards", exact: true });
  const thickness = page.getByRole("textbox", { name: "Tail board thickness" });
  await expect(boards).toHaveAttribute("aria-expanded", "true");
  await expect(thickness).toBeVisible();
  await boards.click();
  await expect(boards).toHaveAttribute("aria-expanded", "false");
  await expect(thickness).toBeHidden();
  await boards.press("Enter");
  await expect(boards).toHaveAttribute("aria-expanded", "true");
  await expect(thickness).toBeVisible();
});
