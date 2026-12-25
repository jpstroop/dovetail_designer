import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";
import { test } from "@playwright/test";
import { openSample } from "../support/browser";
import { resize } from "../support/browser";

/** A mitered through design with every part a page heading can describe, in millimeters. */
const LONGEST_DESCRIPTION = {
  format: "dovetail-design",
  version: 1,
  units: "mm",
  width: 762.3,
  slope: "1:7.5",
  proud: 1.6,
  chamfer: 0.8,
  tail_board: { thickness: 19.1, species: "mahogany" },
  pin_board: { thickness: 19.1, species: "mahogany" },
  joint: { type: "mitered", top: 12.7, bottom: 12.7, miter_style: "half_tail" },
  layout: { type: "even", tails: 12 },
};

/** A letter page within its half-inch margins, in CSS pixels. */
const PRINTED_PAGE = { width: 7.5 * 96, height: 10 * 96 };

/** The printed heading's height and the space above its text, in CSS pixels. */
const PRINTED_HEAD = { height: 0.95 * 96, space: 0.25 * 96 };

/**
 * Expects the printed layout to take one letter page within its margins, with the drawing whole,
 * clear of the heading.
 */
async function expectOnePage(page: Page): Promise<void> {
  const printed = page.getByRole("region", { name: "Printable layout" });
  await expect(printed.getByRole("img")).toHaveCount(1);
  const size = await page.evaluate(() => ({
    width: document.documentElement.scrollWidth,
    height: document.documentElement.scrollHeight,
  }));
  expect(size).toEqual(PRINTED_PAGE);
  const sheet = await printed.locator(".print-sheet").boundingBox();
  const head = await printed.locator(".print-head").boundingBox();
  const drawing = await printed.getByRole("img").boundingBox();
  if (sheet === null || head === null || drawing === null) {
    throw new Error("Expected a printed sheet with a heading and a drawing.");
  }
  const slack = 0.5;
  expect(drawing.x).toBeGreaterThanOrEqual(sheet.x - slack);
  expect(drawing.y).toBeGreaterThanOrEqual(sheet.y - slack);
  expect(drawing.x + drawing.width).toBeLessThanOrEqual(sheet.x + sheet.width + slack);
  expect(drawing.y + drawing.height).toBeLessThanOrEqual(sheet.y + sheet.height + slack);
  const below = drawing.y >= head.y + head.height - slack;
  const turned = drawing.x + drawing.width <= head.x + slack;
  expect(below || turned).toBe(true);
}

/**
 * Expects the printed heading at its full height, with its space above the text as it's read:
 * from the top of a portrait page, or from the right of a landscape one, turned on its side.
 */
async function expectSpaceAboveHeading(
  page: Page,
  orientation: "portrait" | "landscape",
): Promise<void> {
  const printed = page.getByRole("region", { name: "Printable layout" });
  const sheet = await printed.locator(".print-sheet").boundingBox();
  const head = await printed.locator(".print-head").boundingBox();
  const title = await printed.getByRole("heading", { name: "Dovetail layout" }).boundingBox();
  if (sheet === null || head === null || title === null) {
    throw new Error("Expected a printed sheet with a titled heading.");
  }
  const portrait = orientation === "portrait";
  const space = portrait ? title.y - sheet.y : sheet.x + sheet.width - (title.x + title.width);
  expect(space).toBeCloseTo(PRINTED_HEAD.space, 0);
  expect(portrait ? head.height : head.width).toBeCloseTo(PRINTED_HEAD.height, 0);
}

test.beforeEach(async ({ page }) => {
  await openSample(page);
});

test("prints only the layout", async ({ page }) => {
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("region", { name: "Printable layout" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Layout drawing" })).toBeHidden();
  await expect(page.getByRole("complementary", { name: "Controls" })).toBeHidden();
  await expect(page.getByRole("heading", { name: "Dovetail Designer" })).toBeHidden();
  const printed = page.getByRole("region", { name: "Printable layout" });
  const color = (selector: string, property: string): Promise<string> =>
    printed
      .locator(selector)
      .first()
      .evaluate((node, name) => getComputedStyle(node).getPropertyValue(name), property);
  expect(await color(".print-head", "color")).toBe("rgb(0, 0, 0)");
  await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
  await expect(page).toHaveTitle("through-even-6in-layout");
});

test("prints the dimensions black in either theme, keeping them soft on screen", async ({
  page,
}) => {
  const ink = (region: string, selector: string, property: string): Promise<string> =>
    page
      .getByRole("region", { name: region })
      .locator(selector)
      .first()
      .evaluate((node, name) => getComputedStyle(node).getPropertyValue(name), property);
  for (const theme of ["dark", "light"]) {
    await page.emulateMedia({ media: "screen" });
    const html = page.locator("html");
    if ((await html.getAttribute("data-theme")) !== theme) {
      await page
        .getByRole("button", { name: theme === "light" ? "Light mode" : "Dark mode" })
        .click();
    }
    await expect(html).toHaveAttribute("data-theme", theme);
    expect(await ink("Layout drawing", ".mark-text", "fill")).toBe("rgb(26, 26, 26)");
    await page.emulateMedia({ media: "print" });
    expect(await ink("Printable layout", ".mark-text", "fill")).toBe("rgb(0, 0, 0)");
    expect(await ink("Printable layout", ".mark-arrow", "fill")).toBe("rgb(0, 0, 0)");
    expect(await ink("Printable layout", ".mark-line", "stroke")).toBe("rgb(0, 0, 0)");
  }
});

for (const width of ["3", "12", "36"]) {
  test(`prints a ${width} inch board whole on one letter page`, async ({ page }) => {
    const field = page.getByRole("textbox", { name: "Width", exact: true });
    await field.fill(width);
    await field.press("Enter");
    await resize(page, PRINTED_PAGE);
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".print-sheet.portrait")).toBeVisible();
    await expectOnePage(page);
  });
}

for (const { marking, orientation, scale } of [
  { marking: "Dimensions", orientation: "portrait", scale: "1:4.27" },
  { marking: "Diagonal ruler", orientation: "landscape", scale: "1:7.71" },
] as const) {
  test(`prints space above the heading and every line of the longest description, ${orientation}`, async ({
    page,
  }) => {
    await page
      .locator("header.dtaw-header")
      .getByRole("button", { name: "Open", exact: true })
      .click();
    const dialog = page.getByRole("dialog", { name: "Open design" });
    await dialog.getByLabel("Open file…").setInputFiles({
      name: "long.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(LONGEST_DESCRIPTION)),
    });
    await expect(dialog).toBeHidden();
    await page.getByRole("radio", { name: marking }).click();
    await resize(page, PRINTED_PAGE);
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(`.print-sheet.${orientation}`)).toBeVisible();
    await expectOnePage(page);
    await expectSpaceAboveHeading(page, orientation);
    const head = page.getByRole("region", { name: "Printable layout" }).locator(".print-head");
    await expect(head).toContainText(
      "Mitered through dovetail (miters: bottom 12.7 mm, top 12.7 mm; half tails at the miters), " +
        "1:7.5 slope (7.6°), 762.3 mm wide. Tail board: 19.1 mm thick, mahogany/sapele. " +
        "Pin board: 19.1 mm thick, mahogany/sapele. Proud: 1.6 mm, ends chamfered 0.8 mm." +
        `Scale: ${scale}.`,
    );
    const hidden = await head.evaluate((node) => node.scrollHeight - node.clientHeight);
    expect(hidden).toBeLessThanOrEqual(0);
  });
}

test("prints a single sheet from the browser's own print to PDF", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Only Chrome writes a PDF here.");
  for (const marking of ["Dimensions", "Diagonal ruler"]) {
    await page.getByRole("radio", { name: marking }).click();
    const pdf = await page.pdf({ preferCSSPageSize: true });
    expect(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g), marking).toHaveLength(1);
  }
});
