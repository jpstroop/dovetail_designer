import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { DocumentError } from "../../../src/core/document/documentError";
import { choice } from "../../../src/core/document/fields";
import { inner } from "../../../src/core/document/fields";
import { isFields } from "../../../src/core/document/fields";
import { number } from "../../../src/core/document/fields";
import { object } from "../../../src/core/document/fields";
import { onlyKnown } from "../../../src/core/document/fields";
import { parseObject } from "../../../src/core/document/fields";
import { pathOf } from "../../../src/core/document/fields";
import { read } from "../../../src/core/document/fields";
import { readHeader } from "../../../src/core/document/fields";
import { readList } from "../../../src/core/document/fields";
import { required } from "../../../src/core/document/fields";
import { text } from "../../../src/core/document/fields";
import { problemOf } from "../../support/problemOf";
import { wholeNumber } from "../../../src/core/document/fields";

const root = { fields: { a: 1, b: "x", list: [1, 2], box: { c: 2 } }, path: "" };
const nested = { fields: { a: 1 }, path: "outer.0" };

describe("document fields", () => {
  it("names fields by their path", () => {
    expect(pathOf(root, "a")).toBe("a");
    expect(pathOf(nested, "a")).toBe("outer.0.a");
  });

  it("reads a document's text as an object, or says why it can't", () => {
    expect(parseObject('{"a":1}', "a file")).toEqual({ fields: { a: 1 }, path: "" });
    expect(() => parseObject("{", "a file")).toThrow(/^not valid JSON: /);
    expect(() => parseObject("[]", "a file")).toThrow(/^a file must be a JSON object$/);
    expect(() => parseObject("{", "a file")).toThrow(DocumentError);
  });

  it("tells objects from other values", () => {
    expect(isFields({})).toBe(true);
    expect(isFields([])).toBe(false);
    expect(isFields(null)).toBe(false);
    expect(isFields("x")).toBe(false);
  });

  it("rejects unknown fields and a wrong header", () => {
    expect(
      problemOf(() => {
        onlyKnown(nested, ["b"]);
      }),
    ).toMatch(/^outer\.0\.a: unknown field$/);
    const header = { fields: { format: "f", version: 1 }, path: "" };
    expect(() => {
      readHeader(header, "f", 1);
    }).not.toThrow();
    expect(
      problemOf(() => {
        readHeader(header, "g", 1);
      }),
    ).toMatch(/^format: expected "g", got "f"$/);
    expect(
      problemOf(() => {
        readHeader(header, "f", 2);
      }),
    ).toMatch(/^version: expected 2, got 1$/);
  });

  it("reads inner objects, values and lists", () => {
    expect(inner(root, "box")).toEqual({ fields: { c: 2 }, path: "box" });
    expect(inner(root, "none")).toBeUndefined();
    expect(problemOf(() => inner(root, "a"))).toMatch(/^a: expected an object, got 1$/);
    expect(read(root, "a", number)).toBe(1);
    expect(read(root, "none", number)).toBeUndefined();
    expect(problemOf(() => read(root, "b", number))).toMatch(/^b: expected a number, got "x"$/);
    expect(required(root, "b", text)).toBe("x");
    expect(problemOf(() => required(root, "none", text))).toMatch(/^none: required$/);
    expect(readList(root, "list", wholeNumber)).toEqual([1, 2]);
    expect(readList(root, "none", wholeNumber)).toBeUndefined();
    expect(problemOf(() => readList(root, "a", wholeNumber))).toMatch(
      /^a: expected a list, got 1$/,
    );
    expect(problemOf(() => readList(root, "list", text))).toMatch(
      /^list\.0: expected text, got 1$/,
    );
  });

  it("parses single values", () => {
    const pick = choice(["x", "y", "z"]);
    expect(pick("y")).toBe("y");
    expect(() => pick("w")).toThrow(/^expected "x", "y" or "z", got "w"$/);
    expect(() => wholeNumber(1.5)).toThrow(/^expected a whole number, got 1.5$/);
    expect(object({ a: 1 })).toEqual({ a: 1 });
    expect(() => object([1])).toThrow(/^expected an object, got \[1\]$/);
  });
});
