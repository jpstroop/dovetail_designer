import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { DesignError } from "../../../src/core/design/designError";

describe("DesignError", () => {
  it("keeps the field at fault apart from its message", () => {
    const error = new DesignError("must be greater than zero", "layout.pin_width");
    expect(error.message).toBe("must be greater than zero");
    expect(error.field).toBe("layout.pin_width");
    expect(error.name).toBe("DesignError");
  });

  it("can be about the design as a whole", () => {
    const error = new DesignError("miters leave no width for the dovetails");
    expect(error.message).toBe("miters leave no width for the dovetails");
    expect(error.field).toBeUndefined();
  });
});
