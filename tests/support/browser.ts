import type { JSHandle } from "@playwright/test";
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

async function pixels(page: Page, shot: Buffer): Promise<JSHandle<ImageData>> {
  return page.evaluateHandle(async (base64) => {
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
  }, shot.toString("base64"));
}

async function changedShare(canvas: Locator, before: Buffer, after: Buffer): Promise<number> {
  const page = canvas.page();
  const [a, b] = await Promise.all([pixels(page, before), pixels(page, after)]);
  const share = await page.evaluate(
    ({ a: was, b: is, threshold }) => {
      if (was.width !== is.width || was.height !== is.height) {
        return 1;
      }
      let changed = 0;
      for (let pixel = 0; pixel < was.data.length; pixel += 4) {
        for (let channel = pixel; channel < pixel + 4; channel += 1) {
          if (Math.abs((was.data[channel] ?? 0) - (is.data[channel] ?? 0)) > threshold) {
            changed += 1;
            break;
          }
        }
      }
      return changed / (was.width * was.height);
    },
    { a, b, threshold: CHANNEL_THRESHOLD },
  );
  await Promise.all([a.dispose(), b.dispose()]);
  return share;
}

/** The room around what the 3D view shows, as shares of the view's width and height. */
export type Room = Readonly<Record<"left" | "right" | "top" | "bottom", number>>;

/** The room around the boards in the 3D view once it stops changing. */
export async function roomAround(canvas: Locator): Promise<Room> {
  const page = canvas.page();
  const shot = await pixels(page, await stableShot(canvas));
  const room = await page.evaluate(
    ({ shot: { data, width, height }, threshold }) => {
      const background = 4 * Math.floor(width / 2);
      let [left, right, top, bottom] = [width, -1, height, -1];
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const pixel = 4 * (y * width + x);
          const drawn = [0, 1, 2].some(
            (channel) =>
              Math.abs((data[pixel + channel] ?? 0) - (data[background + channel] ?? 0)) >
              threshold,
          );
          if (drawn) {
            left = Math.min(left, x);
            right = Math.max(right, x);
            top = Math.min(top, y);
            bottom = Math.max(bottom, y);
          }
        }
      }
      return {
        left: left / width,
        right: (width - 1 - right) / width,
        top: top / height,
        bottom: (height - 1 - bottom) / height,
      };
    },
    { shot, threshold: CHANNEL_THRESHOLD },
  );
  await shot.dispose();
  return room;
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

/** Sets the page in the font `family`, or back in its own font when `family` is undefined. */
export async function setFont(page: Page, family: string | undefined): Promise<void> {
  await page.locator(".dovetail-designer").evaluate((designer: HTMLElement, font) => {
    designer.style.setProperty("--sans", font);
  }, family ?? "");
}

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
  await expect.poll(() => page.evaluate(() => innerWidth)).toBe(size.width);
  await expect(page.locator(".dtaw-toolbar-phone")).toHaveCount(
    size.width <= PHONE_SCREEN_PX ? 1 : 0,
  );
}
