import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { newDesign } from "../../src/core/design/design";
import { evaluate } from "../../src/core/evaluate";
import { plainMessage } from "../../src/ui/problem";
import { problemAt } from "../../src/ui/problem";

describe("plainMessage", () => {
  it("drops the field and starts with a capital", () => {
    expect(plainMessage({ message: "width: must be greater than zero", field: "width" })).toBe(
      "Must be greater than zero",
    );
    expect(plainMessage({ message: "miters leave no width", field: undefined })).toBe(
      "Miters leave no width",
    );
    expect(plainMessage({ message: "other: text", field: "width" })).toBe("Other: text");
  });
});

describe("problemAt", () => {
  it("gives the message only for the field at fault", () => {
    const failed = evaluate(newDesign(0, "in"));
    expect(problemAt(failed, "width")).toBe("Must be greater than zero");
    expect(problemAt(failed, "slope")).toBeUndefined();
    expect(problemAt(evaluate(newDesign(152.4, "in")), "width")).toBeUndefined();
  });
});
