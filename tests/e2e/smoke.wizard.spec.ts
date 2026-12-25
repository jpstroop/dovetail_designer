import { expect } from "@playwright/test";
import { test } from "@playwright/test";
import { openSample } from "../support/browser";

test.beforeEach(async ({ page }) => {
  await openSample(page);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("asks for the units at the top of the New design steps, inside the screen", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    await page
      .getByRole("dialog", { name: "Menu" })
      .getByRole("button", { name: "New", exact: true })
      .click();
    const wizard = page.getByRole("dialog", { name: "New design" });
    const units = wizard.getByRole("radiogroup", { name: "Units" });
    const type = wizard.getByRole("group", { name: "Joint type" });
    await expect(units).toBeInViewport({ ratio: 1 });
    const [unitsBox, typeBox] = [await units.boundingBox(), await type.boundingBox()];
    if (unitsBox === null || typeBox === null) {
      throw new Error("The units and the joint type should both be shown");
    }
    expect(unitsBox.y + unitsBox.height).toBeLessThanOrEqual(typeBox.y);
    const [inches, millimeters] = [
      await units.getByRole("radio", { name: "Inches" }).boundingBox(),
      await units.getByRole("radio", { name: "Millimeters" }).boundingBox(),
    ];
    expect(inches?.y).toBe(millimeters?.y);
    const [content, room] = await wizard.evaluate((box) => [box.scrollWidth, box.clientWidth]);
    expect(content).toBeLessThanOrEqual(room);
  });
});

test("makes a half-blind design with the wizard", async ({ page }) => {
  await page
    .locator("header.dtaw-header")
    .getByRole("button", { name: "New", exact: true })
    .click();
  const wizard = page.getByRole("dialog", { name: "New design" });
  const next = wizard.getByRole("button", { name: "Next" });
  await expect(wizard.getByRole("heading", { name: "Step 1 of 4: Joint" })).toBeVisible();
  await wizard.getByRole("radio", { name: /^Half-blind/ }).check();
  const lap = wizard.getByRole("textbox", { name: "Lap" });
  await expect(lap).toHaveValue('3/16"');
  await wizard.getByRole("radio", { name: "Millimeters" }).click();
  await expect(lap).toHaveValue("4.8 mm");
  await wizard.getByRole("radio", { name: "Inches" }).click();
  await expect(lap).toHaveValue('3/16"');
  await expect(wizard.getByRole("textbox", { name: "Proud" })).toHaveCount(0);
  await next.click();
  await expect(wizard.getByRole("heading", { name: "Step 2 of 4: Size and boards" })).toBeFocused();
  await expect(wizard.getByRole("radiogroup", { name: "Units" })).toHaveCount(0);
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
    page.locator("header.dtaw-header").getByRole("button", { name: "Rename Half-blind, 3 tails" }),
  ).toBeVisible();
  await expect(page.getByRole("radio", { name: "Half-blind", exact: true })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await expect(
    page.getByRole("main").getByText(/^Half-blind dovetail with a 3⁄16″ lap/),
  ).toBeVisible();
  const endPins = page.getByRole("radiogroup", { name: "End pins" });
  await expect(endPins.getByRole("radio", { name: "Full" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await endPins.getByRole("radio", { name: "Half" }).click();
  await expect(endPins.getByRole("radio", { name: "Half" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
});
