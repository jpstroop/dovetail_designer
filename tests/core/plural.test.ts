import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { plural } from "../../src/core/plural";

describe("plural", () => {
  it("adds an s to the noun unless the count is one", () => {
    expect(plural(1, "tail")).toBe("1 tail");
    expect(plural(0, "tail")).toBe("0 tails");
    expect(plural(5, "tail")).toBe("5 tails");
  });
});
