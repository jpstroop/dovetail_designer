import { readdirSync } from "node:fs";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { NARROW_PHONE_SCREEN } from "dtaw-common";
import { PHONE_SCREEN } from "dtaw-common";

describe("the stylesheets", () => {
  it("ask for no window widths but a phone's and a narrow phone's", () => {
    const folder = join(import.meta.dirname, "../../src/ui");
    const widths = readdirSync(folder)
      .filter((name) => name.endsWith(".css"))
      .flatMap((name) => [
        ...readFileSync(join(folder, name), "utf8").matchAll(/@media \((max-width: \d+px)\)/g),
      ])
      .map((match) => `(${match[1] ?? ""})`);
    expect(widths.length).toBeGreaterThan(1);
    expect(new Set(widths)).toEqual(new Set([PHONE_SCREEN, NARROW_PHONE_SCREEN]));
  });
});
