import { expect } from "@playwright/test";
import { test } from "@playwright/test";
import { cornerCanvas } from "../support/browser";
import { expectChanged } from "../support/browser";
import { openSample } from "../support/browser";
import { pinsTable } from "../support/browser";
import { stableShot } from "../support/browser";

test.beforeEach(async ({ page }) => {
  await openSample(page);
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
  const endPins = page.getByRole("radiogroup", { name: "End pins" });
  await expect(endPins.getByRole("radio", { name: "Full" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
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
  await expect(page.getByRole("textbox", { name: "Top miter" })).toHaveValue('3/4"');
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
  await expect(page.getByRole("textbox", { name: "Lap" })).toHaveValue('1/4"');
  await expect(page.getByRole("textbox", { name: "Edge to first pin" })).toHaveValue('9/16"');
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
