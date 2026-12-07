import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { newDesign } from "../../../src/core/design/design";
import { parseCollection } from "../../../src/core/document/collection";
import { serializeCollection } from "../../../src/core/document/collection";
import { writeDocument } from "../../../src/core/document/writeDocument";

const design = newDesign(150, "mm");
const entry = { name: "Box", updated: "2026-12-01T10:00:00.000Z", design };

function file(designs: unknown): string {
  return JSON.stringify({ format: "dovetail-designs", version: 1, designs });
}

describe("serializeCollection", () => {
  it("writes a header and each design's name, time and document, naming its schema first", () => {
    const text = serializeCollection([entry]);
    expect(text.endsWith("}\n")).toBe(true);
    expect(
      text.startsWith(
        '{\n  "$schema": "https://jopast.io/dtaw/schemas/dovetail-designs.schema.json",\n',
      ),
    ).toBe(true);
    expect(JSON.parse(text)).toEqual({
      $schema: "https://jopast.io/dtaw/schemas/dovetail-designs.schema.json",
      format: "dovetail-designs",
      version: 1,
      designs: [{ name: "Box", updated: entry.updated, document: writeDocument(design) }],
    });
  });
});

describe("parseCollection", () => {
  it("reads back what it writes", () => {
    expect(parseCollection(serializeCollection([entry, { ...entry, name: "Two" }]))).toEqual([
      entry,
      { ...entry, name: "Two" },
    ]);
    expect(parseCollection(file([]))).toEqual([]);
  });

  it("ignores any schema link, and reads a file without one", () => {
    const linked = JSON.stringify({
      $schema: "other.json",
      format: "dovetail-designs",
      version: 1,
      designs: [],
    });
    expect(parseCollection(linked)).toEqual([]);
    expect(() => parseCollection(linked.replace('"other.json"', "true"))).toThrow(
      /^\$schema: expected text, got true$/,
    );
  });

  it("makes each time an ISO time", () => {
    const [read] = parseCollection(
      file([{ name: "A", updated: "2026-12-01T05:00:00-05:00", document: writeDocument(design) }]),
    );
    expect(read?.updated).toBe("2026-12-01T10:00:00.000Z");
  });

  it("rejects a malformed file, naming the field at fault", () => {
    const document = writeDocument(design);
    expect(() => parseCollection("{")).toThrow(/^not valid JSON/);
    expect(() => parseCollection("[]")).toThrow(/^a designs file must be a JSON object$/);
    expect(() => parseCollection(JSON.stringify({ format: "dovetail-design" }))).toThrow(
      /^format: expected "dovetail-designs", got "dovetail-design"$/,
    );
    expect(() => parseCollection(file([]).replace('"version":1', '"version":2'))).toThrow(
      /^version: expected 1, got 2$/,
    );
    expect(() =>
      parseCollection(JSON.stringify({ format: "dovetail-designs", version: 1 })),
    ).toThrow(/^designs: required$/);
    expect(() => parseCollection(file([]).replace("}", ',"extra":1}'))).toThrow(
      /^extra: unknown field$/,
    );
    expect(() => parseCollection(file([3]))).toThrow(/^designs\.0: expected an object, got 3$/);
    expect(() => parseCollection(file([{ name: "A", updated: entry.updated }]))).toThrow(
      /^designs\.0\.document: required$/,
    );
    expect(() => parseCollection(file([{ updated: entry.updated, document }]))).toThrow(
      /^designs\.0\.name: required$/,
    );
    expect(() => parseCollection(file([{ name: "A", updated: "soon", document }]))).toThrow(
      /^designs\.0\.updated: expected a date and time, got "soon"$/,
    );
    expect(() =>
      parseCollection(file([{ name: "A", updated: entry.updated, document, color: "red" }])),
    ).toThrow(/^designs\.0\.color: unknown field$/);
    expect(() =>
      parseCollection(
        file([{ name: "A", updated: entry.updated, document: { ...document, width: "x" } }]),
      ),
    ).toThrow(/^designs\.0\.document\.width: /);
  });
});
