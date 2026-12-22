import { expect } from "@playwright/test";
import { test } from "@playwright/test";
import { cornerCanvas } from "../support/browser";
import { expectChanged } from "../support/browser";
import { expectSame } from "../support/browser";
import { openSample } from "../support/browser";
import { resize } from "../support/browser";
import { roomAround } from "../support/browser";
import { stableShot } from "../support/browser";

test.beforeEach(async ({ page }) => {
  await openSample(page);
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

for (const { screen, size, fills } of [
  { screen: "a phone", size: { width: 375, height: 812 }, fills: 0.65 },
  { screen: "a laptop", size: { width: 1440, height: 900 }, fills: 0.74 },
  { screen: "a wide desktop", size: { width: 2560, height: 1080 }, fills: 0.74 },
]) {
  test(`starts the corner large and whole on ${screen}, together and apart`, async ({ page }) => {
    await resize(page, size);
    const canvas = cornerCanvas(page);
    const together = await roomAround(canvas);
    expect(1 - together.top - together.bottom).toBeGreaterThan(fills);
    expect(1 - together.top - together.bottom).toBeLessThan(0.82);
    expect(Math.min(...Object.values(together))).toBeGreaterThan(0.005);
    await page.getByRole("button", { name: "Take apart" }).click();
    await expect(page.getByRole("button", { name: "Put together" })).toBeVisible();
    const apart = await roomAround(canvas);
    expect(apart.left).toBeLessThan(together.left);
    expect(Math.min(...Object.values(apart))).toBeGreaterThan(0.005);
  });
}

test("folds the 3D view with its buttons and brings it back as it was", async ({ page }) => {
  const canvas = cornerCanvas(page);
  const heading = page.getByRole("button", { name: "3D view", exact: true });
  const apart = page.getByRole("button", { name: "Take apart" });
  await expect(canvas).toBeVisible();
  const before = await stableShot(canvas);
  await heading.click();
  await expect(heading).toHaveAttribute("aria-expanded", "false");
  await expect(canvas).toBeHidden();
  await expect(apart).toBeHidden();
  await heading.press("Enter");
  await expect(apart).toBeVisible();
  expect((await canvas.boundingBox())?.height).toBeGreaterThan(100);
  await expectSame(canvas, before);
});

test("keeps the 3D view's buttons on one row beside its heading", async ({ page }) => {
  await resize(page, { width: 1440, height: 900 });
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

test.describe("on a phone", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("keeps the field being edited in place, with the problem in sight, while the 3D view is folded", async ({
    page,
  }) => {
    const view = page.getByRole("region", { name: "3D view" });
    const heading = view.getByRole("button", { name: "3D view", exact: true });
    await heading.click();
    const width = page.getByRole("textbox", { name: "Width", exact: true });
    await width.scrollIntoViewIfNeeded();
    const below = async (): Promise<number> =>
      ((await width.boundingBox())?.y ?? 0) - ((await view.boundingBox())?.y ?? 0);
    const before = await below();
    await width.fill("1/4");
    await width.press("Enter");
    const problem = view.getByRole("alert");
    await expect(problem).toHaveText(/^Pins add up to/);
    await expect(problem).toBeInViewport();
    await expect(heading).toHaveAttribute("aria-expanded", "false");
    await expect(width).toBeInViewport();
    expect(Math.abs((await below()) - before)).toBeLessThan(2);
  });
});

test("shows a problem that names no field under the folded 3D view's heading", async ({ page }) => {
  await resize(page, { width: 1440, height: 900 });
  const view = page.getByRole("region", { name: "3D view" });
  await view.getByRole("button", { name: "3D view", exact: true }).click();
  const width = page.getByRole("textbox", { name: "Width", exact: true });
  await width.fill("1/4");
  await width.press("Enter");
  const problem = view.getByRole("alert");
  await expect(problem).toHaveText(/^Pins add up to/);
  const heading = await view.getByRole("heading", { name: "3D view" }).boundingBox();
  const box = await problem.boundingBox();
  expect(box?.y ?? 0).toBeGreaterThan((heading?.y ?? 0) + (heading?.height ?? 0));
  const panel = await view.boundingBox();
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThan((panel?.y ?? 0) + (panel?.height ?? 0));
});

test("keeps a problem that names no field in sight over the 3D view", async ({ page }) => {
  await resize(page, { width: 1440, height: 900 });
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
