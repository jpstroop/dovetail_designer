import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";
import { test } from "@playwright/test";
import { setFont } from "dtaw-common/testing";
import { titleRowFit } from "dtaw-common/testing";
import { drawingToggle } from "../support/browser";
import { openSample } from "../support/browser";
import { pinsTable } from "../support/browser";
import { resize } from "../support/browser";
import { drawingRowFit } from "../support/drawingRowFit";
import { showRowFit } from "../support/showRowFit";
import { DESIGNER } from "../support/fitConditions";
import { WORKSPACE } from "../support/fitConditions";
import { FONTS } from "../support/fitConditions";
import { PHONE_WIDTHS } from "../support/fitConditions";

/** A window, in CSS pixels, with room to spare beside the drawing's heading in every font. */
const ROOMY_WINDOW = { width: 1600, height: 900 } as const;

/** How far, in CSS pixels, a window is from the one the drawing's heading and buttons just fill. */
const NEAR_FIT_PX = 2;

/**
 * Expects the layout's Show label beside its choices, or above them only when they can't fit
 * beside it, with the choices on one row and everything readable inside the window.
 */
async function expectShowFits(
  page: Page,
  width: number,
  family: string | undefined,
): Promise<void> {
  const fit = await showRowFit(page);
  expect({ width, family, ...fit }).toEqual({
    width,
    family,
    placement: fit.fitsBeside ? "beside" : "above",
    fitsBeside: fit.fitsBeside,
    rows: 1,
    clipped: 0,
    outside: 0,
  });
}

test.beforeEach(async ({ page }) => {
  await openSample(page);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("shows Show beside the drawing's choices or above them, and prints the drawing folded", async ({
    page,
  }) => {
    const heading = drawingToggle(page);
    await expect(heading).toHaveText("Layout drawing");
    const drawing = page.getByRole("img", { name: "Layout of the tail board’s outside face" });
    await expect(drawing).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Layout drawing" }).getByText("Show", { exact: true }),
    ).toBeVisible();
    await expectShowFits(page, 375, undefined);
    await heading.click();
    await expect(drawing).toBeHidden();
    await page.getByRole("button", { name: "Pins and tails", exact: true }).click();
    await expect(pinsTable(page)).toBeHidden();
    await page.emulateMedia({ media: "print" });
    await expect(
      page.getByRole("region", { name: "Printable layout" }).getByRole("img").first(),
    ).toBeVisible();
  });
});

test("keeps the layout's Show label and choices readable inside a phone's window in any font", async ({
  page,
}) => {
  const show = page.getByRole("radiogroup", { name: "Show" });
  await expect(show).toBeVisible();
  for (const width of PHONE_WIDTHS) {
    await resize(page, { width, height: 812 });
    await expect(show).toBeVisible();
    for (const family of FONTS) {
      await setFont(page, DESIGNER, family);
      const { pageOverflow } = await titleRowFit(page, WORKSPACE);
      expect({ width, family, pageOverflow }).toEqual({ width, family, pageOverflow: 0 });
      await expectShowFits(page, width, family);
    }
  }
});

test("fits the drawing's buttons beside a heading as short as Layout, in any font", async ({
  page,
}) => {
  for (const family of FONTS) {
    await setFont(page, DESIGNER, family);
    await resize(page, ROOMY_WINDOW);
    const { spare } = await drawingRowFit(page, "Layout");
    const filled = ROOMY_WINDOW.width - Math.round(spare);
    for (const [width, beside] of [
      [filled + NEAR_FIT_PX, true],
      [filled - NEAR_FIT_PX, false],
    ] as const) {
      await resize(page, { ...ROOMY_WINDOW, width });
      const fit = await drawingRowFit(page, "Layout");
      expect({ family, width, beside: fit.beside }).toEqual({ family, width, beside });
    }
  }
});

test("marks the drawing with the dimensions, the distances, the ruler or nothing", async ({
  page,
}) => {
  const drawing = page.getByRole("img", { name: "Layout of the tail board’s outside face" });
  await expect(drawing.locator(".dimensions text").first()).toBeVisible();
  await page.getByRole("radio", { name: "Distances from the top edge" }).click();
  await expect(drawing.locator(".dimensions")).toHaveCount(0);
  await expect(drawing.locator(".distances text").first()).toBeVisible();
  await page.getByRole("radio", { name: "Diagonal ruler" }).click();
  await expect(drawing.locator(".distances")).toHaveCount(0);
  const reading = drawing.locator(".ruler text").filter({ hasText: /^8″$/ });
  await expect(reading).toBeVisible();
  expect(await reading.evaluate((node) => getComputedStyle(node).stroke)).toBe(
    "rgb(255, 255, 255)",
  );
  await page.getByRole("radio", { name: "None" }).click();
  await expect(drawing.locator(".dimensions, .distances, .ruler")).toHaveCount(0);
  await expect(drawing.locator("text")).toHaveText(["Dotted areas are the pin board"]);
});

test("draws the layout's lines black, over white where they cross the wood", async ({ page }) => {
  const drawing = page.getByRole("region", { name: "Layout drawing" });
  const color = (selector: string, property: string): Promise<string> =>
    drawing
      .locator(selector)
      .first()
      .evaluate((node, name) => getComputedStyle(node).getPropertyValue(name), property);
  const black = "rgb(0, 0, 0)";
  const white = "rgb(255, 255, 255)";
  await page.getByRole("radio", { name: "Half-blind", exact: true }).click();
  expect(await color(".tail-board", "stroke")).toBe(black);
  expect(await color(".pin-board", "stroke")).toBe(black);
  expect(await color(".pin-outline", "stroke")).toBe(black);
  expect(await color(".stipple", "fill")).toBe(black);
  expect(await color(".hidden-backing", "stroke")).toBe(white);
  expect(await color(".hidden-dashes", "stroke")).toBe(black);
  await page.getByRole("radio", { name: "Secret mitered" }).click();
  expect(await color(".sloped-face", "fill")).toBe(white);
  expect(await color(".hatching", "stroke")).toBe(black);
});

test("zooms the drawing in, pans it and fits it again", async ({ page }) => {
  const drawing = page.getByRole("img", { name: "Layout of the tail board’s outside face" });
  const viewBox = async (): Promise<ReadonlyArray<number>> =>
    ((await drawing.getAttribute("viewBox")) ?? "").split(" ").map(Number);
  const fit = await viewBox();
  await page.getByRole("button", { name: "Zoom in" }).click();
  await page.getByRole("button", { name: "Zoom in" }).click();
  const zoomed = await viewBox();
  expect(zoomed[2]).toBeLessThan((fit[2] ?? 0) / 2);
  await expect(drawing).toHaveCSS("cursor", "grab");
  await drawing.scrollIntoViewIfNeeded();
  const box = await drawing.boundingBox();
  const x = (box?.x ?? 0) + (box?.width ?? 0) / 2;
  const y = (box?.y ?? 0) + 100;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 60, y - 30, { steps: 4 });
  await page.mouse.up();
  const panned = await viewBox();
  expect(panned[0]).toBeGreaterThan(zoomed[0] ?? 0);
  expect(panned[2]).toBeCloseTo(zoomed[2] ?? 0);
  await page.getByRole("button", { name: "Fit" }).click();
  expect(await viewBox()).toEqual(fit);
});
