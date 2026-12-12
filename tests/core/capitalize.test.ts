import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { capitalize } from "../../src/core/capitalize";
import { uncapitalize } from "../../src/core/capitalize";

describe("capitalize", () => {
  it("makes the first letter a capital and leaves the rest", () => {
    expect(capitalize("must be greater than zero")).toBe("Must be greater than zero");
    expect(capitalize("")).toBe("");
  });
});

describe("uncapitalize", () => {
  it("makes the first letter lower case and leaves the rest", () => {
    expect(uncapitalize("Hatched faces are mitered")).toBe("hatched faces are mitered");
    expect(uncapitalize("")).toBe("");
  });
});
