import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";
import { test } from "@playwright/test";

function pinsTable(page: Page) {
  return page.getByRole("table", { name: "Pins and tails" });
}

test.beforeEach(async ({ page }) => {
  const errors: Array<string> = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.goto("/");
  const start = page.getByRole("dialog", { name: "Start a design" });
  await expect(start).toBeVisible();
  await expect(start.getByRole("button", { name: "New design" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(start).toBeHidden();
  await expect(page.getByRole("heading", { name: "Dovetail Designer" })).toBeVisible();
  await expect(pinsTable(page).getByRole("row")).toHaveCount(10);
  expect(errors).toEqual([]);
});

test("opens straight to the saved design, without the start dialog", async ({ page }) => {
  await page.getByRole("textbox", { name: "Width", exact: true }).fill("8");
  await page.getByRole("textbox", { name: "Width", exact: true }).press("Enter");
  await page.reload();
  await expect(page.getByRole("textbox", { name: "Width", exact: true })).toHaveValue("8″");
  await expect(page.getByRole("dialog", { name: "Start a design" })).toBeHidden();
});

test("puts the 3D view beside the controls, filling most of the height", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const canvas = await page.getByLabel(/^The corner in 3D/).boundingBox();
  const controls = await page.getByRole("complementary", { name: "Controls" }).boundingBox();
  expect(canvas?.height).toBeGreaterThan(550);
  expect(controls?.x).toBeGreaterThan((canvas?.x ?? 0) + (canvas?.width ?? 0));
});

test("shows the layout's heading above the fold and scrolls to it", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => {
    window.scrollTo(0, 0);
  });
  const heading = page.getByRole("main").getByRole("button", { name: "Layout", exact: true });
  await expect(heading).toBeInViewport();
  await expect(page.getByRole("radiogroup", { name: "Show" })).toBeInViewport();
  await heading.click();
  await expect
    .poll(async () => (await page.getByRole("region", { name: "Layout drawing" }).boundingBox())?.y)
    .toBeLessThan(40);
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

test("keeps every segmented control's options on one row", async ({ page }) => {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 800 });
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

test("changes the table with a slider", async ({ page }) => {
  const tails = page.getByRole("slider", { name: "Tails" });
  await tails.focus();
  await tails.press("ArrowRight");
  await expect(page.getByRole("textbox", { name: "Tails" })).toHaveValue("5");
  await expect(pinsTable(page).getByRole("row")).toHaveCount(12);
});

test("makes a half-blind design with the wizard", async ({ page }) => {
  await page.getByRole("button", { name: "New design" }).click();
  const wizard = page.getByRole("dialog", { name: "New design" });
  const next = wizard.getByRole("button", { name: "Next" });
  for (let step = 0; step < 7; step += 1) await next.click();
  await wizard.getByLabel(/^Half-blind/).check();
  await next.click();
  await expect(wizard.getByLabel(/^Lap/)).toHaveValue("3/16");
  for (let step = 0; step < 6; step += 1) await next.click();
  await expect(wizard.getByRole("table", { name: "Pins and tails" })).toBeVisible();
  await wizard.getByRole("button", { name: "Use this layout" }).click();
  await expect(wizard).toBeHidden();
  await expect(page.getByRole("radio", { name: "Half-blind", exact: true })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await expect(
    page.getByRole("main").getByText(/^Half-blind dovetail with a 3⁄16″ lap/),
  ).toBeVisible();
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
  const json = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save JSON" }).click();
  expect((await json).suggestedFilename()).toBe("mitered-half-tail-even-6in.json");
});

test("makes a mitered half-blind joint with half tails at both edges", async ({ page }) => {
  await page.getByRole("radio", { name: "Mitered half-blind" }).click();
  await expect(page.getByRole("radiogroup", { name: "Miter style" })).toHaveCount(0);
  await expect(page.getByRole("textbox", { name: "Proud" })).toHaveCount(0);
  await expect(
    page.getByRole("main").getByText(/^Mitered half-blind dovetail \(half tails at the edges\)/),
  ).toBeVisible();
  await expect(pinsTable(page).getByRole("rowheader").first()).toHaveText("Tail 1");
  const canvas = page.getByLabel(/^The corner in 3D/);
  const together = await canvas.screenshot();
  await page.getByRole("button", { name: "Take apart" }).click();
  await expect.poll(async () => (await canvas.screenshot()).equals(together)).toBe(false);
  const json = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save JSON" }).click();
  expect((await json).suggestedFilename()).toBe("mitered-half-blind-even-6in.json");
});

test("makes a secret mitered joint hidden on both faces, mitered at the edges", async ({
  page,
}) => {
  await page.getByRole("radio", { name: "London" }).click();
  await page.getByRole("radio", { name: "Secret mitered" }).click();
  await expect(page.getByRole("textbox", { name: "Lap" })).toHaveValue("1⁄4″");
  await expect(page.getByRole("textbox", { name: "Edge to first pin" })).toHaveValue("9⁄16″");
  await expect(page.getByRole("radiogroup", { name: "Layout type" })).toHaveCount(0);
  await expect(page.getByRole("textbox", { name: "Tails" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Pin width" })).toBeVisible();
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
    page.getByRole("img", { name: "Layout of the joint inside the laps" }),
  ).toBeVisible();
  const canvas = page.getByLabel(/^The corner in 3D/);
  const together = await canvas.screenshot();
  await page.getByRole("button", { name: "Take apart" }).click();
  await expect.poll(async () => (await canvas.screenshot()).equals(together)).toBe(false);
  const json = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save JSON" }).click();
  expect((await json).suggestedFilename()).toBe("secret-mitered-even-6in.json");
});

test("takes the corner apart in a canvas that renders", async ({ page }) => {
  const canvas = page.getByLabel(/^The corner in 3D/);
  await expect(canvas).toBeVisible();
  const box = await canvas.boundingBox();
  expect(box?.height).toBeGreaterThan(100);
  const together = await canvas.screenshot();
  await page.getByRole("button", { name: "Take apart" }).click();
  await expect(page.getByRole("button", { name: "Put together" })).toBeVisible();
  await expect.poll(async () => (await canvas.screenshot()).equals(together)).toBe(false);
});

test("hides each board and shows it again", async ({ page }) => {
  const canvas = page.getByLabel(/^The corner in 3D/);
  await expect(canvas).toBeVisible();
  for (const board of ["pin", "tail"]) {
    const both = await canvas.screenshot();
    const hide = page.getByRole("button", { name: `Hide ${board} board` });
    await expect(hide).toHaveAttribute("aria-pressed", "false");
    await hide.click();
    const show = page.getByRole("button", { name: `Show ${board} board` });
    await expect(show).toHaveAttribute("aria-pressed", "true");
    await expect.poll(async () => (await canvas.screenshot()).equals(both)).toBe(false);
    await show.click();
    await expect(page.getByRole("button", { name: `Hide ${board} board` })).toBeVisible();
    await expect.poll(async () => (await canvas.screenshot()).equals(both)).toBe(true);
  }
});

test("turns the corner and resets the view, leaving the boards apart", async ({ page }) => {
  const canvas = page.getByLabel(/^The corner in 3D/);
  await expect(canvas).toBeVisible();
  await page.getByRole("button", { name: "Take apart" }).click();
  await expect(page.getByRole("button", { name: "Put together" })).toBeVisible();
  let apart = await canvas.screenshot();
  await expect
    .poll(async () => {
      const shot = await canvas.screenshot();
      const still = shot.equals(apart);
      apart = shot;
      return still;
    })
    .toBe(true);
  const box = await canvas.boundingBox();
  const x = (box?.x ?? 0) + (box?.width ?? 0) / 2;
  const y = (box?.y ?? 0) + (box?.height ?? 0) / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 150, y + 40, { steps: 6 });
  await page.mouse.up();
  await expect.poll(async () => (await canvas.screenshot()).equals(apart)).toBe(false);
  await page.getByRole("button", { name: "Reset view" }).click();
  await expect.poll(async () => (await canvas.screenshot()).equals(apart)).toBe(true);
  await expect(page.getByRole("button", { name: "Put together" })).toBeVisible();
});

test("keeps the 3D view's buttons on one row beside its heading", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const view = page.getByRole("region", { name: "3D view" });
  const tops = await Promise.all(
    [
      view.getByRole("heading", { name: "3D view" }),
      view.getByRole("button", { name: "Hide pin board" }),
      view.getByRole("button", { name: "Hide tail board" }),
      view.getByRole("button", { name: "Take apart" }),
      view.getByRole("button", { name: "Reset view" }),
    ].map(async (item) => {
      const box = await item.boundingBox();
      return (box?.y ?? 0) + (box?.height ?? 0) / 2;
    }),
  );
  for (const top of tops) expect(Math.abs(top - (tops[0] ?? 0))).toBeLessThan(2);
});

test("keeps a problem that names no field in sight over the 3D view", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const width = page.getByRole("textbox", { name: "Width", exact: true });
  await width.fill("1/4");
  await width.press("Enter");
  const problem = page.getByRole("region", { name: "3D view" }).getByRole("alert");
  await expect(problem).toHaveText(/^Pins add up to/);
  await expect(
    page.getByRole("complementary", { name: "Controls" }).getByRole("alert"),
  ).toHaveCount(0);
  await page.mouse.wheel(0, 300);
  await expect.poll(async () => (await problem.boundingBox())?.y).toBeLessThan(20);
  await expect(problem).toBeInViewport();
});

test("marks the drawing with the dimensions, the distances or nothing", async ({ page }) => {
  const drawing = page.getByRole("img", { name: "Layout of the tail board’s outside face" });
  await expect(drawing.locator(".dimensions text").first()).toBeVisible();
  await page.getByRole("radio", { name: "Distances from the top edge" }).click();
  await expect(drawing.locator(".dimensions")).toHaveCount(0);
  await expect(drawing.locator(".distances text").first()).toBeVisible();
  await page.getByRole("radio", { name: "None" }).click();
  await expect(drawing.locator("text")).toHaveCount(0);
});

test("zooms the drawing in, pans it and fits it again", async ({ page }) => {
  const drawing = page.getByRole("img", { name: "Layout of the tail board’s outside face" });
  const viewBox = async () =>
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

test("saves the design under its name", async ({ page }) => {
  const json = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save JSON" }).click();
  expect((await json).suggestedFilename()).toBe("through-even-6in.json");
});

test("prints only the full-size layout", async ({ page }) => {
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("region", { name: "Printable layout" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Layout drawing" })).toBeHidden();
  await expect(page.getByRole("complementary", { name: "Controls" })).toBeHidden();
  await expect(page.getByRole("heading", { name: "Dovetail Designer" })).toBeHidden();
  const bar = await page.getByRole("img", { name: "Calibration bar, 2 inches" }).boundingBox();
  expect(bar?.width).toBeCloseTo(2.2 * 96, 0);
  await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
  await expect(page).toHaveTitle("through-even-6in-layout");
});
