import type { Locator } from "@playwright/test";
import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";
import { test } from "@playwright/test";
import { NARROW_PHONE_SCREEN } from "dtaw-common";
import { setFont } from "dtaw-common/testing";
import { titleRowFit } from "dtaw-common/testing";
import { cornerCanvas } from "../support/browser";
import { expectChanged } from "../support/browser";
import { expectSame } from "../support/browser";
import { openSample } from "../support/browser";
import { pinsTable } from "../support/browser";
import { resize } from "../support/browser";
import { stableShot } from "../support/browser";
import { drawingRowFit } from "../support/drawingRowFit";
import { showRowFit } from "../support/showRowFit";

/** The selector of the designer, which sets the page's font. */
const DESIGNER = ".dovetail-designer";

/** The selector of the element under the header. */
const WORKSPACE = ".workspace";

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

/** The heading that folds the layout drawing, whatever it reads at the window's width. */
function drawingToggle(page: Page): Locator {
  return page
    .getByRole("region", { name: "Layout drawing", exact: true })
    .getByRole("heading", { level: 2 })
    .getByRole("button");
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

test("opens straight to the saved design, without the start dialog", async ({ page }) => {
  await page.getByRole("textbox", { name: "Width", exact: true }).fill("8");
  await page.getByRole("textbox", { name: "Width", exact: true }).press("Enter");
  await page
    .locator("header.dtaw-header")
    .getByRole("button", { name: "Save", exact: true })
    .click();
  const naming = page.getByRole("dialog", { name: "Save design as" });
  await naming.getByRole("textbox", { name: "Name" }).fill("Drawer");
  await naming.getByRole("button", { name: "Save" }).click();
  await expect(naming).toBeHidden();
  await page.reload();
  await expect(page.getByRole("textbox", { name: "Width", exact: true })).toHaveValue('8"');
  await expect(page.getByRole("dialog", { name: "Start a design" })).toBeHidden();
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

  test("asks for the units at the top of the New design steps, inside the screen", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    await page
      .getByRole("dialog", { name: "Menu" })
      .getByRole("button", { name: "New", exact: true })
      .click();
    const wizard = page.getByRole("dialog", { name: "New design" });
    const units = wizard.getByRole("radiogroup", { name: "Units" });
    const type = wizard.getByRole("group", { name: "Joint type" });
    await expect(units).toBeInViewport({ ratio: 1 });
    const [unitsBox, typeBox] = [await units.boundingBox(), await type.boundingBox()];
    if (unitsBox === null || typeBox === null) {
      throw new Error("The units and the joint type should both be shown");
    }
    expect(unitsBox.y + unitsBox.height).toBeLessThanOrEqual(typeBox.y);
    const [inches, millimeters] = [
      await units.getByRole("radio", { name: "Inches" }).boundingBox(),
      await units.getByRole("radio", { name: "Millimeters" }).boundingBox(),
    ];
    expect(inches?.y).toBe(millimeters?.y);
    const [content, room] = await wizard.evaluate((box) => [box.scrollWidth, box.clientWidth]);
    expect(content).toBeLessThanOrEqual(room);
  });
});

/**
 * The page's own font, the generic families a browser may put in its place, and a wide sans-serif
 * that a phone or a Linux machine may use.
 */
const FONTS = [
  undefined,
  "sans-serif",
  "serif",
  "monospace",
  'Verdana, "DejaVu Sans", sans-serif',
] as const;

/** Phone widths, in CSS pixels, from the narrowest in use to a large Android phone. */
const PHONE_WIDTHS = [320, 375, 412] as const;

/** The smallest size of a button meant for a finger. */
const TOUCH_TARGET_PX = 44;

/** The least room the rename field needs while it is open. */
const RENAME_FIELD_PX = 80;

const LONG_NAME = "Blanket chest, bottom corner with the wide tails";

for (const width of PHONE_WIDTHS) {
  test.describe(`on a ${width} px phone`, () => {
    test.use({ viewport: { width, height: 812 } });

    test(`fits the title row in any font`, async ({ page }) => {
      const header = page.locator("header.dtaw-header");
      const row = header.locator(".dtaw-toolbar-row");
      await expect(header.getByRole("button")).toHaveText(["Untitled", "Save", "Menu"]);
      await expect(header.getByRole("status")).toHaveCount(0);
      const narrow = await page.evaluate((query) => matchMedia(query).matches, NARROW_PHONE_SCREEN);
      for (const step of ["short", "open", "long"] as const) {
        if (step === "open") {
          await row.getByRole("button", { name: "Rename Untitled" }).click();
          await expect(row.getByRole("textbox", { name: "Design name" })).toBeFocused();
        }
        if (step === "long") {
          await row.getByRole("textbox", { name: "Design name" }).fill(LONG_NAME);
          await page.keyboard.press("Enter");
          await expect(row.getByRole("button", { name: `Rename ${LONG_NAME}` })).toBeVisible();
        }
        for (const family of FONTS) {
          await setFont(page, DESIGNER, family);
          const fit = await titleRowFit(page, WORKSPACE);
          const buttons = fit.middles.slice(1);
          const middle = buttons[0] ?? Infinity;
          expect({ family, step, buttons }).toEqual({
            family,
            step,
            buttons: buttons.map(() => middle),
          });
          if (narrow) expect(fit.nameBottom).toBeLessThanOrEqual(fit.buttonsTop);
          else expect(Math.abs((fit.middles[0] ?? Infinity) - middle)).toBeLessThanOrEqual(1);
          expect({ family, step, ...fit }).toMatchObject({
            family,
            step,
            overflow: 0,
            overlap: 0,
            pageOverflow: 0,
          });
          expect(fit.narrowest).toBeGreaterThanOrEqual(TOUCH_TARGET_PX);
          expect(fit.lowest).toBeGreaterThanOrEqual(TOUCH_TARGET_PX);
          expect(fit.renameWidth).toBeGreaterThanOrEqual(
            step === "open" ? RENAME_FIELD_PX : TOUCH_TARGET_PX,
          );
          expect(fit.renameHeight).toBeGreaterThanOrEqual(TOUCH_TARGET_PX);
        }
      }
    });
  });
}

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

/** A window, in CSS pixels, with room to spare beside the drawing's heading in every font. */
const ROOMY_WINDOW = { width: 1600, height: 900 } as const;

/** How far, in CSS pixels, a window is from the one the drawing's heading and buttons just fill. */
const NEAR_FIT_PX = 2;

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

test("keeps Help and the theme switch in a phone's menu, where Escape closes only Help", async ({
  page,
}) => {
  await resize(page, { width: 375, height: 812 });
  await page.locator(".dtaw-toolbar-row").getByRole("button", { name: "Menu" }).click();
  const menu = page.getByRole("dialog", { name: "Menu" });
  await expect(menu.getByRole("button")).toHaveText([
    "Close",
    "New",
    "Open",
    "Save as",
    "Rename",
    "Delete",
    "Help",
    "",
  ]);
  await expect(menu.getByRole("checkbox", { name: "Autosave" })).toBeVisible();
  await expect(menu.getByRole("button", { name: /^(Light|Dark) mode$/ })).toBeVisible();
  await menu.getByRole("button", { name: "Help" }).click();
  const help = page.getByRole("dialog", { name: "Help" });
  await expect(help).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(help).toBeHidden();
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
});

test("keeps every file action, Help and the theme switch in the header above a phone's width", async ({
  page,
}) => {
  await resize(page, { width: 375, height: 812 });
  for (const width of [601, 1280]) {
    await resize(page, { width, height: 900 });
    const header = page.locator("header.dtaw-header");
    await expect(header.getByRole("button")).toHaveText([
      "Untitled",
      "New",
      "Open",
      "Save",
      "Save as",
      "Rename",
      "Delete",
      "Help",
      "",
    ]);
    await expect(header.getByRole("status")).toBeVisible();
    await expect(header.getByRole("button", { name: "Menu" })).toHaveCount(0);
  }
});

/** Window widths, in CSS pixels, from just above a phone's to a desktop's. */
const WIDE_WIDTHS = [601, 620, 660, 700, 740, 800, 1280] as const;

/** The header's height at every wide width in every font, by width and font. */
async function wideHeaderHeights(page: Page): Promise<Readonly<Record<string, number>>> {
  const heights: Record<string, number> = {};
  for (const width of WIDE_WIDTHS) {
    await resize(page, { width, height: 900 });
    for (const family of FONTS) {
      await setFont(page, DESIGNER, family);
      heights[`${String(width)} px, ${family ?? "page"} font`] = await page
        .locator("header.dtaw-header")
        .evaluate((header) => header.getBoundingClientRect().height);
    }
  }
  return heights;
}

for (const name of ["Chest", "Blanket chest, bottom corner", LONG_NAME]) {
  test(`keeps the header's height while “${name}” is renamed in a wide window`, async ({
    page,
  }) => {
    const title = page.locator(".dtaw-header-title");
    const field = title.getByRole("textbox", { name: "Design name" });
    await title.getByRole("button", { name: "Rename Untitled" }).click();
    await field.fill(name);
    await field.press("Enter");
    await expect(title.getByRole("status")).toHaveText("Saved");
    const closed = await wideHeaderHeights(page);
    await title.getByRole("button", { name: `Rename ${name}` }).click();
    await expect(field).toBeFocused();
    expect(await wideHeaderHeights(page)).toEqual(closed);
    await expect(field).toBeFocused();
  });
}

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

test("keeps every segmented control's options on one row", async ({ page }) => {
  for (const width of [1280, 390]) {
    await resize(page, { width, height: 800 });
    for (const joint of ["Through", "Mitered"]) {
      await page.getByRole("radio", { name: joint, exact: true }).click();
      const rows = await page
        .getByRole("radiogroup")
        .evaluateAll((groups) =>
          groups.map(
            (group) =>
              new Set(
                [...group.querySelectorAll('[role="radio"]')].map((radio) =>
                  Math.round(radio.getBoundingClientRect().top),
                ),
              ).size,
          ),
        );
      expect(rows.length).toBeGreaterThan(4);
      expect(rows.every((count) => count === 1)).toBe(true);
    }
  }
});

test("moves between a segmented control's choices with the arrow keys, here and in the wizard", async ({
  page,
}) => {
  const press = async (within: Locator, from: string, key: string, to: string): Promise<void> => {
    await within.getByRole("radio", { name: from, exact: true }).focus();
    await page.keyboard.press(key);
    const chosen = within.getByRole("radio", { name: to, exact: true });
    await expect(chosen).toBeFocused();
    await expect(chosen).toHaveAttribute("aria-checked", "true");
  };
  const controls = page.getByRole("complementary", { name: "Controls" });
  await press(controls, "Through", "ArrowRight", "Half-blind");
  await press(controls, "Half-blind", "ArrowLeft", "Through");
  const show = page.getByRole("radiogroup", { name: "Show" });
  await press(show, "None", "ArrowLeft", "Diagonal ruler");
  await page
    .locator("header.dtaw-header")
    .getByRole("button", { name: "New", exact: true })
    .click();
  const units = page
    .getByRole("dialog", { name: "New design" })
    .getByRole("radiogroup", { name: "Units" });
  await press(units, "Inches", "ArrowRight", "Millimeters");
});

test("shows where the focus is in Help opened with a key after the mouse, and gives it back", async ({
  page,
}) => {
  const button = page.getByRole("button", { name: "Help" });
  const close = page.getByRole("dialog", { name: "Help" }).getByRole("button", { name: "Close" });
  await button.click();
  await close.click();
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(close).toBeFocused();
  expect(await close.evaluate((el) => el.matches(":focus-visible"))).toBe(true);
  await page.keyboard.press("Enter");
  await expect(button).toBeFocused();
});

test("reports text it can't read only once typing is done", async ({ page }) => {
  const pin = page.getByRole("textbox", { name: "Pin width at baseline" });
  const unread = page.getByRole("alert").filter({ hasText: /^Cannot read/ });
  await pin.fill("");
  for (const key of ["3", "/", "8"]) {
    await pin.press(key);
    await expect(unread).toHaveCount(0);
  }
  await expect(pin).toHaveAttribute("aria-invalid", "false");
  await pin.press("Tab");
  await expect(pin).toHaveValue('3/8"');
  await pin.fill("3/x");
  await expect(unread).toHaveCount(0);
  await pin.blur();
  await expect(unread).toHaveText(/^Cannot read "3\/x" as a length/);
  await expect(pin).toHaveValue("3/x");
  await pin.fill("1/4");
  await expect(unread).toHaveCount(0);
});

test("changes the table with a slider", async ({ page }) => {
  const tails = page.getByRole("slider", { name: "Tails" });
  await tails.focus();
  await tails.press("ArrowRight");
  await expect(page.getByRole("textbox", { name: "Tails" })).toHaveValue("5");
  await expect(pinsTable(page).getByRole("row")).toHaveCount(12);
});

test("sets only the table's millimeters in tabular figures, and the text boxes in both units", async ({
  page,
}) => {
  const field = page.getByRole("textbox", { name: "Width", exact: true });
  const cells = pinsTable(page).getByRole("cell");
  for (const [unit, shown, figures] of [
    ["Inches", /″$/, "normal"],
    ["Millimeters", / mm$/, "tabular-nums"],
  ] as const) {
    await page.getByRole("radio", { name: unit }).click();
    await expect(cells.first()).toHaveText(shown);
    const used = await cells.evaluateAll((all) =>
      all.map((cell) => getComputedStyle(cell).fontVariantNumeric),
    );
    expect(new Set(used)).toEqual(new Set([figures]));
    await expect(field).toHaveCSS("font-variant-numeric", "tabular-nums");
  }
});

test("shows the longest lengths whole in their fields, in either unit", async ({ page }) => {
  const field = page.getByRole("textbox", { name: "Width", exact: true });
  for (const [unit, longest] of [
    ["Inches", "35 63/64"],
    ["Millimeters", "913.7"],
  ] as const) {
    await page.getByRole("radio", { name: unit }).click();
    await field.fill(longest);
    await field.press("Enter");
    await expect(field).toHaveValue(unit === "Inches" ? '35 63/64"' : "913.7 mm");
    const [shown, room] = await field.evaluate((input) => [input.scrollWidth, input.clientWidth]);
    expect(shown).toBeLessThanOrEqual(room);
  }
});

test("makes a half-blind design with the wizard", async ({ page }) => {
  await page
    .locator("header.dtaw-header")
    .getByRole("button", { name: "New", exact: true })
    .click();
  const wizard = page.getByRole("dialog", { name: "New design" });
  const next = wizard.getByRole("button", { name: "Next" });
  await expect(wizard.getByRole("heading", { name: "Step 1 of 4: Joint" })).toBeVisible();
  await wizard.getByRole("radio", { name: /^Half-blind/ }).check();
  const lap = wizard.getByRole("textbox", { name: "Lap" });
  await expect(lap).toHaveValue('3/16"');
  await wizard.getByRole("radio", { name: "Millimeters" }).click();
  await expect(lap).toHaveValue("4.8 mm");
  await wizard.getByRole("radio", { name: "Inches" }).click();
  await expect(lap).toHaveValue('3/16"');
  await expect(wizard.getByRole("textbox", { name: "Proud" })).toHaveCount(0);
  await next.click();
  await expect(wizard.getByRole("heading", { name: "Step 2 of 4: Size and boards" })).toBeFocused();
  await expect(wizard.getByRole("radiogroup", { name: "Units" })).toHaveCount(0);
  await next.click();
  await expect(wizard.getByRole("img", { name: /^Layout of the tail board/ })).toBeVisible();
  const tails = wizard.getByRole("textbox", { name: "Tails" });
  await tails.fill("30");
  await tails.press("Enter");
  await expect(next).toBeDisabled();
  await expect(wizard.getByText(/^This design doesn’t work yet/)).toBeVisible();
  await tails.fill("3");
  await tails.press("Enter");
  await next.click();
  await expect(wizard.getByText("Half-blind, 3⁄16″ lap")).toBeVisible();
  await expect(wizard.getByRole("textbox", { name: "Name" })).toHaveValue("Half-blind, 3 tails");
  await wizard.getByRole("button", { name: "Create design" }).click();
  await expect(wizard).toBeHidden();
  await expect(
    page.locator("header.dtaw-header").getByRole("button", { name: "Rename Half-blind, 3 tails" }),
  ).toBeVisible();
  await expect(page.getByRole("radio", { name: "Half-blind", exact: true })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await expect(
    page.getByRole("main").getByText(/^Half-blind dovetail with a 3⁄16″ lap/),
  ).toBeVisible();
  const endPins = page.getByRole("radiogroup", { name: "End pins" });
  await expect(endPins.getByRole("radio", { name: "Full" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await endPins.getByRole("radio", { name: "Half" }).click();
  await expect(endPins.getByRole("radio", { name: "Half" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
});

test("puts a half tail beside the miter", async ({ page }) => {
  await page.getByRole("radio", { name: "Mitered", exact: true }).click();
  await expect(page.getByRole("radio", { name: "Half-pin" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await page.getByRole("radio", { name: "Half-tail" }).click();
  await expect(page.getByRole("radio", { name: "Half-tail" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await expect(page.getByRole("main").getByText(/half tails at the miters\)/)).toBeVisible();
  await expect(pinsTable(page).getByRole("rowheader").first()).toHaveText("Tail 1");
  await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
  await expect(page).toHaveTitle("mitered-half-tail-even-6in-layout");
});

test("makes a mitered half-blind joint with butt ends and the pins showing on the tail board", async ({
  page,
}) => {
  await page.getByRole("radio", { name: "Mitered half-blind" }).click();
  await expect(page.getByRole("radiogroup", { name: "Miter style" })).toHaveCount(0);
  const top = page.getByRole("radiogroup", { name: "Top end" });
  await expect(top.getByRole("radio", { name: "Butt" })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByRole("textbox", { name: "Proud" })).toHaveCount(0);
  const endPins = page.getByRole("radiogroup", { name: "End pins" });
  await expect(endPins.getByRole("radio", { name: "Full" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await expect(
    page.getByRole("main").getByText(/^Mitered half-blind dovetail \(butt ends\)/),
  ).toBeVisible();
  await expect(pinsTable(page).getByRole("rowheader").first()).toHaveText("Pin 1");
  const canvas = cornerCanvas(page);
  const together = await stableShot(canvas);
  await page.getByRole("button", { name: "Take apart" }).click();
  await expectChanged(canvas, together);
  await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
  await expect(page).toHaveTitle("mitered-half-blind-even-6in-layout");
});

test("chooses each end of a mitered half-blind joint on its own", async ({ page }) => {
  await page.getByRole("radio", { name: "Mitered half-blind" }).click();
  const top = page.getByRole("radiogroup", { name: "Top end" });
  const bottom = page.getByRole("radiogroup", { name: "Bottom end" });
  await top.getByRole("radio", { name: "Half-pin miter" }).click();
  await expect(page.getByRole("textbox", { name: "Top miter" })).toHaveValue('3/4"');
  await expect(page.getByRole("textbox", { name: "Bottom miter" })).toHaveCount(0);
  await expect(
    page
      .getByRole("main")
      .getByText(/^Mitered half-blind dovetail \(top: half-pin miter 3⁄4″; bottom: butt\)/),
  ).toBeVisible();
  await bottom.getByRole("radio", { name: "Half-tail miter" }).click();
  await expect(page.getByRole("textbox", { name: "Bottom miter" })).toBeVisible();
  await expect(pinsTable(page).getByRole("rowheader").first()).toHaveText("Tail 1");
  await expect(page.getByRole("main").getByText(/bottom: half-tail miter/)).toBeVisible();
  await top.getByRole("radio", { name: "Butt" }).click();
  await bottom.getByRole("radio", { name: "Butt" }).click();
  await expect(page.getByRole("textbox", { name: "Top miter" })).toHaveCount(0);
  await expect(
    page.getByRole("main").getByText(/^Mitered half-blind dovetail \(butt ends\)/),
  ).toBeVisible();
});

test("makes a secret mitered joint hidden on both faces, mitered at the edges", async ({
  page,
}) => {
  await page.getByRole("radio", { name: "Graduated" }).click();
  await page.getByRole("radio", { name: "Secret mitered" }).click();
  await expect(page.getByRole("textbox", { name: "Lap" })).toHaveValue('1/4"');
  await expect(page.getByRole("textbox", { name: "Edge to first pin" })).toHaveValue('9/16"');
  await expect(page.getByRole("radiogroup", { name: "Layout type" })).toHaveCount(0);
  await expect(page.getByRole("textbox", { name: "Tails" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Pin width at baseline" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Proud" })).toHaveCount(0);
  await expect(page.getByRole("radiogroup", { name: "End pins" })).toHaveCount(0);
  await expect(
    page
      .getByRole("main")
      .getByText(
        /^Secret mitered dovetail with a 1⁄4″ lap on each board, first pin 9⁄16″ from each edge/,
      ),
  ).toBeVisible();
  const rows = pinsTable(page).getByRole("rowheader");
  await expect(rows.first()).toHaveText("Bottom miter");
  await expect(rows.last()).toHaveText("Top miter");
  await page.getByRole("textbox", { name: "Edge to first pin" }).fill("3/4");
  await expect(pinsTable(page).getByRole("row", { name: /Bottom miter/ })).toContainText("3⁄4″");
  await expect(
    page.getByRole("img", { name: /^Layout of the tail board’s inside face/ }),
  ).toBeVisible();
  const canvas = cornerCanvas(page);
  const together = await stableShot(canvas);
  await page.getByRole("button", { name: "Take apart" }).click();
  await expectChanged(canvas, together);
  await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
  await expect(page).toHaveTitle("secret-mitered-even-6in-layout");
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

test("sets the site's saved theme before the page draws", async ({ page }) => {
  await page.evaluate(() => {
    localStorage.setItem("dtaw-theme", "light");
  });
  await page.addInitScript(() => {
    const watcher = new MutationObserver(() => {
      const body = document.querySelector("body");
      if (body !== null) {
        watcher.disconnect();
        body.dataset["themeAtStart"] =
          document.documentElement.getAttribute("data-theme") ?? "none";
      }
    });
    watcher.observe(document, { childList: true, subtree: true });
  });
  await page.reload();
  await expect(page.locator("body")).toHaveAttribute("data-theme-at-start", "light");
  await expect(page.getByRole("button", { name: "Dark mode" })).toBeVisible();
});

test("serves every icon the page links to", async ({ page }) => {
  const hrefs = await page
    .locator('head link[rel="icon"], head link[rel="apple-touch-icon"]')
    .evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""));
  expect(hrefs).toEqual(["./mark-small.svg"]);
  for (const href of hrefs) {
    const response = await page.request.get(new URL(href, page.url()).href);
    expect(response.ok(), href).toBe(true);
    expect(response.headers()["content-type"], href).toMatch(/^image\//);
  }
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
