import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { joinPath } from "../../src/core/fieldProblem";
import { problemText } from "../../src/core/fieldProblem";

describe("problemText", () => {
  it("puts the field at fault before the message", () => {
    expect(problemText({ message: "required", field: "width" })).toBe("width: required");
    expect(problemText({ message: "not valid JSON", field: undefined })).toBe("not valid JSON");
  });
});

describe("joinPath", () => {
  it("names a field inside the object at a path", () => {
    expect(joinPath("", "width")).toBe("width");
    expect(joinPath("designs.0.document", "width")).toBe("designs.0.document.width");
  });

  it("names the object itself when there is no field", () => {
    expect(joinPath("designs.0.document", undefined)).toBe("designs.0.document");
    expect(joinPath("", undefined)).toBeUndefined();
  });
});
