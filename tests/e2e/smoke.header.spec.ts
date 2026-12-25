import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";
import { test } from "@playwright/test";
import { NARROW_PHONE_SCREEN } from "dtaw-common";
import { setFont } from "dtaw-common/testing";
import { titleRowFit } from "dtaw-common/testing";
import { openSample } from "../support/browser";
import { resize } from "../support/browser";
import { DESIGNER } from "../support/fitConditions";
import { WORKSPACE } from "../support/fitConditions";
import { FONTS } from "../support/fitConditions";
import { PHONE_WIDTHS } from "../support/fitConditions";

/** The smallest size of a button meant for a finger. */
const TOUCH_TARGET_PX = 44;

/** The least room the rename field needs while it is open. */
const RENAME_FIELD_PX = 80;

const LONG_NAME = "Blanket chest, bottom corner with the wide tails";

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

test.beforeEach(async ({ page }) => {
  await openSample(page);
});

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
