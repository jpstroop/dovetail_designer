import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { documentKind } from "../../../src/core/document/documentKind";

describe("documentKind", () => {
  it("tells a design from a backup by the format it names", () => {
    expect(documentKind('{"format":"dovetail-design"}')).toBe("design");
    expect(documentKind('{"format":"dovetail-designs"}')).toBe("collection");
  });

  it("gives nothing for any other file", () => {
    expect(documentKind('{"format":"something"}')).toBeUndefined();
    expect(documentKind("{}")).toBeUndefined();
    expect(documentKind("[]")).toBeUndefined();
    expect(documentKind("not json")).toBeUndefined();
  });
});
