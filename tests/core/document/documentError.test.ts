import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { DocumentError } from "../../../src/core/document/documentError";

describe("DocumentError", () => {
  it("carries its message and the field at fault under its own name", () => {
    const error = new DocumentError("required", "designs.0.document.width");
    expect(error.message).toBe("required");
    expect(error.field).toBe("designs.0.document.width");
    expect(error.name).toBe("DocumentError");
    expect(error).toBeInstanceOf(Error);
  });

  it("can be about the document as a whole", () => {
    expect(new DocumentError("a design document must be a JSON object").field).toBeUndefined();
  });
});
