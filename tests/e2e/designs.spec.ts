import type { Locator } from "@playwright/test";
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

function header(page: Page): Locator {
  return page.locator("header.dtaw-header");
}

function tool(page: Page, name: string): Locator {
  return header(page).getByRole("button", { name, exact: true });
}

function nameButton(page: Page, name: string): Locator {
  return header(page).getByRole("button", { name: `Rename ${name}`, exact: true });
}

function saveStatus(page: Page): Locator {
  return header(page).locator(".dtaw-status");
}

function width(page: Page): Locator {
  return page.getByRole("textbox", { name: "Width", exact: true });
}

async function setWidth(page: Page, value: string): Promise<void> {
  await width(page).fill(value);
  await width(page).press("Enter");
}

function openDialog(page: Page): Locator {
  return page.getByRole("dialog", { name: "Open design" });
}

async function showOpen(page: Page): Promise<void> {
  await tool(page, "Open").click();
  await expect(openDialog(page)).toBeVisible();
}

async function enterName(page: Page, dialog: string, value: string): Promise<void> {
  const shown = page.getByRole("dialog", { name: dialog });
  await expect(shown).toBeVisible();
  const field = shown.getByRole("textbox", { name: "Name" });
  await expect(field).toBeFocused();
  await field.fill(value);
  await field.press("Enter");
  await expect(shown).toBeHidden();
}

async function openFile(page: Page, file: keyof typeof DOCUMENTS): Promise<void> {
  await showOpen(page);
  await openDialog(page)
    .getByLabel("Open file…")
    .setInputFiles({
      name: file,
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(DOCUMENTS[file])),
    });
  await expect(openDialog(page)).toBeHidden();
  await expect(nameButton(page, file.replace(".json", ""))).toBeVisible();
}

function row(page: Page, design: string): Locator {
  return openDialog(page)
    .getByRole("listitem")
    .filter({ has: page.locator(".dtaw-saved-name", { hasText: new RegExp(`^${design}$`) }) });
}

async function backUp(page: Page): Promise<string> {
  await showOpen(page);
  const download = page.waitForEvent("download");
  await openDialog(page).getByRole("button", { name: "Back up" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("dovetail-designer-backup.json");
  return file.path();
}

test("saves the sample with Save and keeps it through a reload", async ({ page }) => {
  await start(page);
  await expect(nameButton(page, "Untitled")).toBeVisible();
  await expect(saveStatus(page)).toHaveText("Not saved");
  await expect(tool(page, "Save")).toBeDisabled();
  await expect(header(page).getByRole("checkbox", { name: "Autosave" })).not.toBeChecked();
  await setWidth(page, "8");
  await expect(header(page).getByRole("img", { name: "Unsaved changes" })).toBeVisible();
  await tool(page, "Save").click();
  const field = page.getByRole("dialog", { name: "Save design as" }).getByRole("textbox");
  await expect(field).toHaveValue("Untitled");
  await enterName(page, "Save design as", "Blanket chest corners");
  await expect(nameButton(page, "Blanket chest corners")).toBeVisible();
  await expect(saveStatus(page)).toHaveText("Saved");
  await expect(tool(page, "Save")).toBeDisabled();

  await setWidth(page, "9");
  await expect(saveStatus(page)).toHaveText("Not saved");
  await tool(page, "Save").click();
  await expect(saveStatus(page)).toHaveText("Saved");

  await nameButton(page, "Blanket chest corners").click();
  const inPlace = header(page).getByRole("textbox", { name: "Design name" });
  await expect(inPlace).toBeFocused();
  await inPlace.fill("Chest corners");
  await inPlace.press("Enter");
  await expect(nameButton(page, "Chest corners")).toBeVisible();

  await page.reload();
  await expect(width(page)).toHaveValue("9″");
  await expect(saveStatus(page)).toHaveText("Saved");
  await expect(page.getByRole("dialog", { name: "Start a design" })).toBeHidden();
  await showOpen(page);
  const only = openDialog(page).getByRole("listitem");
  await expect(only).toHaveCount(1);
  await expect(only).toContainText("Chest corners");
  await expect(only.getByRole("button", { name: "Open “Chest corners”" })).toBeDisabled();
  const download = page.waitForEvent("download");
  await only.getByRole("button", { name: "Download “Chest corners”" }).click();
  expect((await download).suggestedFilename()).toBe("chest-corners.json");
});

test("saves a copy with Save as, leaving the original as last saved", async ({ page }) => {
  await start(page);
  await tool(page, "Save as").click();
  await enterName(page, "Save design as", "Drawer");
  await expect(nameButton(page, "Drawer")).toBeVisible();

  await setWidth(page, "8");
  await tool(page, "Save as").click();
  const field = page.getByRole("dialog", { name: "Save design as" }).getByRole("textbox");
  await expect(field).toHaveValue("Drawer");
  await enterName(page, "Save design as", "Wide drawer");
  await expect(nameButton(page, "Wide drawer")).toBeVisible();
  await expect(saveStatus(page)).toHaveText("Saved");

  await showOpen(page);
  await expect(openDialog(page).getByRole("listitem")).toHaveCount(2);
  await expect(row(page, "Wide drawer")).toHaveAttribute("aria-current", "true");
  await row(page, "Drawer").getByRole("button", { name: "Open “Drawer”" }).click();
  await expect(openDialog(page)).toBeHidden();
  await expect(width(page)).toHaveValue("6″");
  await showOpen(page);
  await row(page, "Wide drawer").getByRole("button", { name: "Open “Wide drawer”" }).click();
  await expect(width(page)).toHaveValue("8″");
});

test("asks before losing changes, and deletes the open design", async ({ page }) => {
  await start(page);
  await tool(page, "Save as").click();
  await enterName(page, "Save design as", "Drawer");
  await setWidth(page, "8");

  await tool(page, "New").click();
  const prompt = page.getByRole("dialog", { name: "Unsaved changes" });
  await expect(prompt).toContainText("Save your changes to “Drawer” first?");
  await prompt.getByRole("button", { name: "Cancel" }).click();
  await expect(prompt).toBeHidden();
  await expect(page.getByRole("dialog", { name: "New design" })).toBeHidden();

  await tool(page, "New").click();
  await prompt.getByRole("button", { name: "Don’t save" }).click();
  const wizard = page.getByRole("dialog", { name: "New design" });
  await expect(wizard).toBeVisible();
  await wizard.getByRole("button", { name: "Cancel" }).click();
  await expect(wizard).toBeHidden();
  await expect(width(page)).toHaveValue("8″");

  await tool(page, "Delete").click();
  const confirm = page.getByRole("dialog", { name: "Delete design" });
  await expect(confirm).toContainText("Delete “Drawer”? This can’t be undone.");
  await confirm.getByRole("button", { name: "Delete" }).click();
  await prompt.getByRole("button", { name: "Don’t save" }).click();
  await expect(nameButton(page, "Untitled")).toBeVisible();
  await expect(width(page)).toHaveValue("6″");
  await showOpen(page);
  await expect(openDialog(page).getByText("No saved designs yet.")).toBeVisible();
});

test("opens design files, and renames and deletes saved designs", async ({ page }) => {
  await start(page);
  await openFile(page, "drawer.json");
  await openFile(page, "chest.json");
  await showOpen(page);
  await expect(openDialog(page).getByRole("listitem")).toHaveCount(2);
  await expect(openDialog(page).getByRole("listitem").first()).toContainText("chest");
  await expect(row(page, "chest")).toHaveAttribute("aria-current", "true");
  await row(page, "drawer").getByRole("button", { name: "Open “drawer”" }).click();
  await expect(openDialog(page)).toBeHidden();
  await expect(width(page)).toHaveValue("4″");

  await tool(page, "Rename").click();
  const rename = page.getByRole("dialog", { name: "Rename design" });
  await rename.getByRole("textbox", { name: "Name" }).fill("chest");
  await rename.getByRole("button", { name: "Rename" }).click();
  await expect(rename).toContainText(
    "There’s already a design named “chest”. Replace it, or keep both and name this one “chest (2)”?",
  );
  await rename.getByRole("button", { name: "Keep both" }).click();
  await expect(nameButton(page, "chest (2)")).toBeVisible();

  await showOpen(page);
  await row(page, "chest").getByRole("button", { name: "Delete “chest”" }).click();
  await page
    .getByRole("dialog", { name: "Delete design" })
    .getByRole("button", { name: "Delete" })
    .click();
  await expect(openDialog(page).getByRole("listitem")).toHaveCount(1);
  await expect(row(page, "chest \\(2\\)")).toHaveAttribute("aria-current", "true");
  await openDialog(page).getByRole("button", { name: "Close" }).click();
  await expect(width(page)).toHaveValue("4″");

  await page.reload();
  await expect(width(page)).toHaveValue("4″");
  await expect(nameButton(page, "chest (2)")).toBeVisible();
});

test("backs up every design and restores the backup in another browser", async ({
  page,
  browser,
}) => {
  await start(page);
  await openFile(page, "drawer.json");
  await openFile(page, "chest.json");
  const path = await backUp(page);

  const context = await browser.newContext();
  const fresh = await context.newPage();
  await start(fresh);
  await openFile(fresh, "drawer.json");
  await showOpen(fresh);
  await openDialog(fresh).getByLabel("Restore…").setInputFiles(path);
  await expect(openDialog(fresh).getByRole("status")).toHaveText(
    "Added 1 design: “chest”. Skipped 1 design already saved: “drawer”.",
  );
  await expect(openDialog(fresh).getByRole("listitem")).toHaveCount(2);

  await openDialog(fresh)
    .getByLabel("Open file…")
    .setInputFiles({
      name: "notes.json",
      mimeType: "application/json",
      buffer: Buffer.from("{}"),
    });
  await expect(header(fresh).getByRole("alert")).toHaveText(/^Could not open notes\.json: /);
  await context.close();
});

test("opens a backup from the start dialog", async ({ page, browser }) => {
  await start(page);
  await openFile(page, "chest.json");
  const path = await backUp(page);

  const context = await browser.newContext();
  const fresh = await context.newPage();
  await fresh.goto("/");
  const startDialog = fresh.getByRole("dialog", { name: "Start a design" });
  await startDialog.getByLabel("Open file…").setInputFiles(path);
  await expect(startDialog).toBeHidden();
  await expect(fresh.locator("p.dtaw-message")).toHaveText("Added 1 design: “chest”.");
  await expect(nameButton(fresh, "chest")).toBeVisible();
  await expect(width(fresh)).toHaveValue("12″");
  await context.close();
});

test("saves changes as you work with Autosave on, and remembers it", async ({ page }) => {
  await start(page);
  await header(page).getByRole("checkbox", { name: "Autosave" }).check();
  await expect(tool(page, "Save")).toBeDisabled();
  await setWidth(page, "8");
  await expect(saveStatus(page)).toHaveText("Saved");
  await expect(nameButton(page, "Untitled")).toBeVisible();
  await page.reload();
  await expect(width(page)).toHaveValue("8″");
  await expect(header(page).getByRole("checkbox", { name: "Autosave" })).toBeChecked();
  await expect(page.getByRole("dialog", { name: "Start a design" })).toBeHidden();
});
