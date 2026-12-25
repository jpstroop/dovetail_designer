import type { Locator } from "@playwright/test";
import { expect } from "@playwright/test";
import { test } from "@playwright/test";
import { openSample } from "../support/browser";
import { pinsTable } from "../support/browser";
import { resize } from "../support/browser";

test.beforeEach(async ({ page }) => {
  await openSample(page);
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
