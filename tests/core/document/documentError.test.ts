import { DocumentError as SharedDocumentError } from "dtaw-common/core";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { DocumentError } from "../../../src/core/document/documentError";

describe("DocumentError", () => {
  it("carries the field at fault, and starts its message with it", () => {
    const error = new DocumentError("required", "designs.0.document.width");
    expect(error.message).toBe("designs.0.document.width: required");
    expect(error.field).toBe("designs.0.document.width");
    expect(error.name).toBe("DocumentError");
    expect(error).toBeInstanceOf(SharedDocumentError);
  });

  it("can be about the document as a whole", () => {
    const error = new DocumentError("a design document must be a JSON object");
    expect(error.message).toBe("a design document must be a JSON object");
    expect(error.field).toBeUndefined();
  });
});
