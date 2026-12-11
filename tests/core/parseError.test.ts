import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { ParseError } from "../../src/core/parseError";

describe("ParseError", () => {
  it("carries its message under its own name, with no field", () => {
    const error = new ParseError("enter a whole number");
    expect(error.message).toBe("enter a whole number");
    expect(error.name).toBe("ParseError");
    expect(error).toBeInstanceOf(Error);
    expect("field" in error).toBe(false);
  });
});
