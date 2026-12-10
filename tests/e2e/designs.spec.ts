import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";
import { test } from "@playwright/test";

const DOCUMENTS = {
  "drawer.json": {
    format: "dovetail-design",
    version: 1,
    width: "4",
    layout: { type: "even", tails: 2 },
  },
  "chest.json": {
    format: "dovetail-design",
    version: 1,
    width: "12",
    joint: { type: "half_blind", lap: "1/4" },
    layout: { type: "even", tails: 6 },
  },
};

async function start(page: Page): Promise<void> {
  await page.goto("/");
  const dialog = page.getByRole("dialog", { name: "Start a design" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
}

function designsDialog(page: Page) {
  return page.getByRole("dialog", { name: "My designs" });
}

async function myDesigns(page: Page): Promise<void> {
  await page.getByRole("button", { name: "My designs" }).click();
  await expect(designsDialog(page)).toBeVisible();
}

async function openFile(page: Page, name: keyof typeof DOCUMENTS): Promise<void> {
  await myDesigns(page);
  await designsDialog(page)
    .getByLabel("Open file…")
    .setInputFiles({
      name,
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(DOCUMENTS[name])),
    });
  await expect(designsDialog(page)).toBeHidden();
  await expect(page.locator("p.status")).toHaveText(`Opened ${name}.`);
}

function row(page: Page, name: string) {
  return designsDialog(page)
    .getByRole("listitem")
    .filter({ has: page.locator(".design-name", { hasText: new RegExp(`^${name}$`) }) });
}

test("saves the sample on its first change and keeps it through a reload", async ({ page }) => {
  await start(page);
  const header = page.locator(".header-title");
  await expect(header.getByText("Sample")).toBeVisible();
  await expect(header.getByRole("status")).toHaveText("Not saved");
  await expect(header.getByRole("button")).toHaveCount(0);
  const width = page.getByRole("textbox", { name: "Width", exact: true });
  await width.fill("8");
  await width.press("Enter");
  const name = header.getByRole("button", { name: /^Rename Through, \d+ tails$/ });
  await expect(name).toBeVisible();
  await expect(name).toHaveText(/^Through, \d+ tails$/);
  await expect(header.getByRole("status")).toHaveText("Saved");
  await expect(page.locator("p.status")).toHaveText(
    /^Saved as “Through, \d+ tails”\. Click the name to rename it\.$/,
  );
  await width.fill("9");
  await width.press("Enter");
  await expect(header.getByRole("status")).toHaveText("Saved");

  await name.click();
  const field = header.getByRole("textbox", { name: "Design name" });
  await expect(field).toBeFocused();
  await field.fill("Blanket chest corners");
  await field.press("Enter");
  await expect(header.getByRole("button", { name: "Rename Blanket chest corners" })).toBeVisible();

  await page.reload();
  await expect(header.getByRole("status")).toHaveText("Saved");
  await expect(width).toHaveValue("9″");
  await expect(page.getByRole("dialog", { name: "Start a design" })).toBeHidden();
  await myDesigns(page);
  const only = designsDialog(page).getByRole("listitem");
  await expect(only).toHaveCount(1);
  await expect(only).toContainText("Blanket chest corners");
  await expect(only.getByRole("button", { name: "Opened" })).toBeDisabled();
  const download = page.waitForEvent("download");
  await only.getByRole("button", { name: "Download" }).click();
  expect((await download).suggestedFilename()).toBe("blanket-chest-corners.json");
});

test("saves the original, then a copy as new that takes later changes", async ({ page }) => {
  await start(page);
  const header = page.locator(".header-title");
  const width = page.getByRole("textbox", { name: "Width", exact: true });
  await page.getByRole("button", { name: "Save as new" }).click();
  const field = header.getByRole("textbox", { name: "Design name" });
  await expect(field).toBeFocused();
  await expect(field).toHaveValue(/^Through, \d+ tails$/);
  await field.fill("Drawer");
  await field.press("Enter");
  await expect(header.getByRole("button", { name: "Rename Drawer" })).toBeVisible();

  await width.fill("8");
  await width.press("Enter");
  await page.getByRole("button", { name: "Save as new" }).click();
  await expect(field).toBeFocused();
  await expect(field).toHaveValue("Drawer (2)");
  expect(
    await field.evaluate((el: HTMLInputElement) => [el.selectionStart, el.selectionEnd]),
  ).toEqual([0, 10]);
  await field.press("Escape");
  await expect(header.getByRole("button", { name: "Rename Drawer (2)" })).toBeVisible();
  await page.getByRole("button", { name: "Save as new" }).click();
  await expect(field).toHaveValue("Drawer (3)");
  await page.keyboard.type("Wide drawer");
  await field.press("Enter");
  await expect(header.getByRole("button", { name: "Rename Wide drawer" })).toBeVisible();
  await width.fill("9");
  await width.press("Enter");
  await expect(header.getByRole("status")).toHaveText("Saved");

  await myDesigns(page);
  await expect(designsDialog(page).getByRole("listitem")).toHaveCount(3);
  await expect(row(page, "Drawer \\(2\\)")).toBeVisible();
  await expect(row(page, "Wide drawer")).toHaveAttribute("aria-current", "true");
  await row(page, "Drawer").getByRole("button", { name: "Open" }).click();
  await expect(designsDialog(page)).toBeHidden();
  await expect(width).toHaveValue("8″");
  await myDesigns(page);
  await row(page, "Drawer \\(2\\)").getByRole("button", { name: "Open" }).click();
  await expect(designsDialog(page)).toBeHidden();
  await expect(width).toHaveValue("8″");
  await myDesigns(page);
  await row(page, "Wide drawer").getByRole("button", { name: "Open" }).click();
  await expect(width).toHaveValue("9″");
});

test("opens, renames and deletes saved designs", async ({ page }) => {
  await start(page);
  await openFile(page, "drawer.json");
  await openFile(page, "chest.json");
  await myDesigns(page);
  await expect(designsDialog(page).getByRole("listitem")).toHaveCount(2);
  await expect(designsDialog(page).getByRole("listitem").first()).toContainText("chest");
  await expect(row(page, "chest")).toHaveAttribute("aria-current", "true");

  await row(page, "drawer").getByRole("button", { name: "Open" }).click();
  await expect(designsDialog(page)).toBeHidden();
  await expect(page.getByRole("textbox", { name: "Width", exact: true })).toHaveValue("4″");

  await myDesigns(page);
  await row(page, "drawer").getByRole("button", { name: "Rename" }).click();
  const field = designsDialog(page).getByRole("textbox", { name: "New name for “drawer”" });
  await field.fill("chest");
  await field.press("Enter");
  await expect(row(page, "chest \\(2\\)")).toHaveAttribute("aria-current", "true");
  await expect(page.getByRole("button", { name: "Rename chest (2)" })).toBeAttached();

  await row(page, "chest \\(2\\)").getByRole("button", { name: "Delete" }).click();
  await expect(
    designsDialog(page).getByText("Delete “chest (2)”? This can’t be undone."),
  ).toBeVisible();
  await row(page, "chest \\(2\\)").getByRole("button", { name: "Delete" }).click();
  await expect(designsDialog(page).getByRole("listitem")).toHaveCount(1);
  await expect(row(page, "chest")).toHaveAttribute("aria-current", "true");
  await designsDialog(page).getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("textbox", { name: "Width", exact: true })).toHaveValue("12″");

  await page.reload();
  await expect(page.getByRole("textbox", { name: "Width", exact: true })).toHaveValue("12″");
});

test("backs up every design and opens the backup in another browser", async ({ page, browser }) => {
  await start(page);
  await openFile(page, "drawer.json");
  await openFile(page, "chest.json");
  await myDesigns(page);
  await expect(designsDialog(page).getByRole("listitem")).toHaveCount(2);
  const download = page.waitForEvent("download");
  await designsDialog(page).getByRole("button", { name: "Back up all" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("dovetail-designs.json");
  const path = await file.path();

  const context = await browser.newContext();
  const fresh = await context.newPage();
  await start(fresh);
  await openFile(fresh, "drawer.json");
  await myDesigns(fresh);
  await designsDialog(fresh).getByLabel("Open file…").setInputFiles(path);
  await expect(designsDialog(fresh).getByRole("status")).toHaveText(
    "Added 1 design: “chest”. Skipped 1 design already saved: “drawer”.",
  );
  await expect(designsDialog(fresh).getByRole("listitem")).toHaveCount(2);

  await designsDialog(fresh)
    .getByLabel("Open file…")
    .setInputFiles({
      name: "notes.json",
      mimeType: "application/json",
      buffer: Buffer.from("{}"),
    });
  await expect(designsDialog(fresh).getByRole("status")).toHaveText(
    "That file isn’t a dovetail design or backup.",
  );
  await context.close();
});

test("opens a backup from the start dialog", async ({ page, browser }) => {
  await start(page);
  await openFile(page, "chest.json");
  await myDesigns(page);
  const download = page.waitForEvent("download");
  await designsDialog(page).getByRole("button", { name: "Back up all" }).click();
  const path = await (await download).path();

  const context = await browser.newContext();
  const fresh = await context.newPage();
  await fresh.goto("/");
  const startDialog = fresh.getByRole("dialog", { name: "Start a design" });
  await startDialog.getByLabel("Open file…").setInputFiles(path);
  await expect(startDialog).toBeHidden();
  await expect(fresh.locator("p.status")).toHaveText("Added 1 design: “chest”.");
  await expect(fresh.getByRole("button", { name: "Rename chest" })).toBeVisible();
  await expect(fresh.getByRole("textbox", { name: "Width", exact: true })).toHaveValue("12″");
  await context.close();
});
