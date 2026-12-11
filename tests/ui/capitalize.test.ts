import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { capitalize } from "../../src/ui/capitalize";

describe("capitalize", () => {
  it("makes the first letter a capital and leaves the rest", () => {
    expect(capitalize("must be greater than zero")).toBe("Must be greater than zero");
    expect(capitalize("")).toBe("");
  });
});
