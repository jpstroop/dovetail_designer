import type { Locator } from "@playwright/test";
import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";
import { test } from "@playwright/test";

/** A pixel counts as changed when any channel moves by more than this, out of 255. */
const CHANNEL_THRESHOLD = 16;

/** The 3D view shows the same picture when under this share of its pixels changed. */
const SAME_SHARE = 0.005;

/** The 3D view shows a different picture when over this share of its pixels changed. */
const CHANGED_SHARE = 0.03;

function pinsTable(page: Page): Locator {
  return page.getByRole("table", { name: "Pins and tails" });
}

function cornerCanvas(page: Page): Locator {
  return page.getByLabel(/^The corner in 3D/);
}

async function changedShare(canvas: Locator, before: Buffer, after: Buffer): Promise<number> {
  return canvas.page().evaluate(
    async ({ shots, threshold }) => {
      const [a, b] = await Promise.all(
        shots.map(async (base64) => {
          const image = new Image();
          image.src = `data:image/png;base64,${base64}`;
          await image.decode();
          const board = document.createElement("canvas");
          board.width = image.naturalWidth;
          board.height = image.naturalHeight;
          const context = board.getContext("2d");
          if (context === null) {
            throw new Error("No 2D canvas to decode a screenshot in");
          }
          context.drawImage(image, 0, 0);
          return context.getImageData(0, 0, board.width, board.height);
        }),
      );
      if (a === undefined || b === undefined) {
        throw new Error("Two screenshots are needed");
      }
      if (a.width !== b.width || a.height !== b.height) {
        return 1;
      }
      let changed = 0;
      for (let pixel = 0; pixel < a.data.length; pixel += 4) {
        for (let channel = pixel; channel < pixel + 4; channel += 1) {
          if (Math.abs((a.data[channel] ?? 0) - (b.data[channel] ?? 0)) > threshold) {
            changed += 1;
            break;
          }
        }
      }
      return changed / (a.width * a.height);
    },
    { shots: [before.toString("base64"), after.toString("base64")], threshold: CHANNEL_THRESHOLD },
  );
}

async function stableShot(canvas: Locator): Promise<Buffer> {
  let shot = await canvas.screenshot();
  await expect
    .poll(async () => {
      const next = await canvas.screenshot();
      const share = await changedShare(canvas, shot, next);
      shot = next;
      return share;
    })
    .toBe(0);
  return shot;
}

async function expectSame(canvas: Locator, baseline: Buffer): Promise<void> {
  await expect
    .poll(async () => changedShare(canvas, baseline, await canvas.screenshot()))
    .toBeLessThan(SAME_SHARE);
}

async function expectChanged(canvas: Locator, baseline: Buffer): Promise<void> {
  await expect
    .poll(async () => changedShare(canvas, baseline, await canvas.screenshot()))
    .toBeGreaterThan(CHANGED_SHARE);
}

test.beforeEach(async ({ page }) => {
  const errors: Array<string> = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      errors.push(msg.text());
    }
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
  await page.locator("header.header").getByRole("button", { name: "Save", exact: true }).click();
  const naming = page.getByRole("dialog", { name: "Save design as" });
  await naming.getByRole("textbox", { name: "Name" }).fill("Drawer");
  await naming.getByRole("button", { name: "Save" }).click();
  await expect(naming).toBeHidden();
  await page.reload();
  await expect(page.getByRole("textbox", { name: "Width", exact: true })).toHaveValue("8″");
  await expect(page.getByRole("dialog", { name: "Start a design" })).toBeHidden();
});

test("puts the 3D view beside the controls, filling most of the height", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const canvas = await cornerCanvas(page).boundingBox();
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
  await expect(pin).toHaveValue("3⁄8″");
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

test("makes a half-blind design with the wizard", async ({ page }) => {
  await page.locator("header.header").getByRole("button", { name: "New", exact: true }).click();
  const wizard = page.getByRole("dialog", { name: "New design" });
  const next = wizard.getByRole("button", { name: "Next" });
  await expect(wizard.getByRole("heading", { name: "Step 1 of 4: Joint" })).toBeVisible();
  await wizard.getByRole("radio", { name: /^Half-blind/ }).check();
  await expect(wizard.getByRole("textbox", { name: "Lap" })).toHaveValue("3⁄16″");
  await next.click();
  await expect(wizard.getByRole("heading", { name: "Step 2 of 4: Size and boards" })).toBeFocused();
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
    page.locator("header.header").getByRole("button", { name: "Rename Half-blind, 3 tails" }),
  ).toBeVisible();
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
  await expect(page.getByRole("radiogroup", { name: "End pins" })).toBeVisible();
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
  await expect(page.getByRole("textbox", { name: "Top miter" })).toHaveValue("3⁄4″");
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
  await expect(page.getByRole("textbox", { name: "Lap" })).toHaveValue("1⁄4″");
  await expect(page.getByRole("textbox", { name: "Edge to first pin" })).toHaveValue("9⁄16″");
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

test("takes the corner apart in a canvas that renders", async ({ page }) => {
  const canvas = cornerCanvas(page);
  await expect(canvas).toBeVisible();
  const box = await canvas.boundingBox();
  expect(box?.height).toBeGreaterThan(100);
  const together = await stableShot(canvas);
  await page.getByRole("button", { name: "Take apart" }).click();
  await expect(page.getByRole("button", { name: "Put together" })).toBeVisible();
  await expectChanged(canvas, together);
});

test("hides each board and shows it again", async ({ page }) => {
  const canvas = cornerCanvas(page);
  await expect(canvas).toBeVisible();
  for (const board of ["pin", "tail"]) {
    const both = await stableShot(canvas);
    const hide = page.getByRole("button", { name: `Hide ${board} board` });
    await expect(hide).toHaveAttribute("aria-pressed", "false");
    await hide.click();
    const show = page.getByRole("button", { name: `Show ${board} board` });
    await expect(show).toHaveAttribute("aria-pressed", "true");
    await expectChanged(canvas, both);
    await show.click();
    await expect(page.getByRole("button", { name: `Hide ${board} board` })).toBeVisible();
    await expectSame(canvas, both);
  }
});

test("turns the corner and resets the view, leaving the boards apart", async ({ page }) => {
  const canvas = cornerCanvas(page);
  await expect(canvas).toBeVisible();
  await page.getByRole("button", { name: "Take apart" }).click();
  await expect(page.getByRole("button", { name: "Put together" })).toBeVisible();
  const apart = await stableShot(canvas);
  const box = await canvas.boundingBox();
  const x = (box?.x ?? 0) + (box?.width ?? 0) / 2;
  const y = (box?.y ?? 0) + (box?.height ?? 0) / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 150, y + 40, { steps: 6 });
  await page.mouse.up();
  await expectChanged(canvas, apart);
  await page.getByRole("button", { name: "Reset view" }).click();
  await expectSame(canvas, apart);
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
  for (const top of tops) {
    expect(Math.abs(top - (tops[0] ?? 0))).toBeLessThan(2);
  }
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
  await expect(drawing.locator(".dimensions, .distances")).toHaveCount(0);
  await expect(drawing.locator("text")).toHaveText(["Dotted areas are the pin board"]);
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
