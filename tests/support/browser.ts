import type { Locator } from "@playwright/test";
import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";

/** A pixel counts as changed when any channel moves by more than this, out of 255. */
const CHANNEL_THRESHOLD = 16;

/** The 3D view shows the same picture when under this share of its pixels changed. */
const SAME_SHARE = 0.005;

/** The 3D view shows a different picture when over this share of its pixels changed. */
const CHANGED_SHARE = 0.03;

/** The pin and tail table. */
export function pinsTable(page: Page): Locator {
  return page.getByRole("table", { name: "Pins and tails" });
}

/** The 3D view's canvas. */
export function cornerCanvas(page: Page): Locator {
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

/** A screenshot of the canvas once it stops changing. */
export async function stableShot(canvas: Locator): Promise<Buffer> {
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

/** Waits for the canvas to show the same picture as `baseline`. */
export async function expectSame(canvas: Locator, baseline: Buffer): Promise<void> {
  await expect
    .poll(async () => changedShare(canvas, baseline, await canvas.screenshot()))
    .toBeLessThan(SAME_SHARE);
}

/** Waits for the canvas to show a different picture from `baseline`. */
export async function expectChanged(canvas: Locator, baseline: Buffer): Promise<void> {
  await expect
    .poll(async () => changedShare(canvas, baseline, await canvas.screenshot()))
    .toBeGreaterThan(CHANGED_SHARE);
}

/** Opens the site, closes the start dialog to keep the sample, and checks nothing went wrong. */
export async function openSample(page: Page): Promise<void> {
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
}

/** The widest window, in CSS pixels, that the page lays out for a phone's screen. */
const PHONE_SCREEN_PX = 600;

/**
 * Sets the window to `size` and waits for the page to follow it. Setting the size returns before
 * the page has handled the resize, and the header switches between its phone and wide toolbars
 * only once the media query reports the change, so measuring at once can find the old layout.
 */
export async function resize(
  page: Page,
  size: { readonly width: number; readonly height: number },
): Promise<void> {
  await page.setViewportSize(size);
  await expect(page.locator(".dtaw-toolbar-phone")).toHaveCount(
    size.width <= PHONE_SCREEN_PX ? 1 : 0,
  );
}
