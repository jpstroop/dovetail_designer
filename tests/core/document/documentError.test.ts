import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { DocumentError } from "../../../src/core/document/documentError";

describe("DocumentError", () => {
  it("carries its message under its own name", () => {
    const error = new DocumentError("width: required");
    expect(error.message).toBe("width: required");
    expect(error.name).toBe("DocumentError");
    expect(error).toBeInstanceOf(Error);
  });
});
