import { expect } from "@playwright/test";
import { test } from "@playwright/test";
import { openSample } from "../support/browser";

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
