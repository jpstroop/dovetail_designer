import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { newDesign } from "../../../src/core/design/design";
import { parseCollection } from "../../../src/core/document/collection";
import { serializeCollection } from "../../../src/core/document/collection";
import { problemOf } from "../../support/problemOf";
import { writeDocument } from "../../../src/core/document/writeDocument";

const design = newDesign(150, "mm");
const UPDATED = "2026-12-01T10:00:00.000Z";
const entry = { name: "Box", saved: UPDATED, document: design };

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
      designs: [{ name: "Box", updated: UPDATED, document: writeDocument(design) }],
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
    expect(problemOf(() => parseCollection(linked.replace('"other.json"', "true")))).toMatch(
      /^\$schema: expected text, got true$/,
    );
  });

  it("makes each time an ISO time", () => {
    const [read] = parseCollection(
      file([{ name: "A", updated: "2026-12-01T05:00:00-05:00", document: writeDocument(design) }]),
    );
    expect(read?.saved).toBe(UPDATED);
  });

  it("rejects a malformed file, naming the field at fault", () => {
    const document = writeDocument(design);
    expect(() => parseCollection("{")).toThrow(/^not valid JSON/);
    expect(() => parseCollection("[]")).toThrow(/^a designs file must be a JSON object$/);
    expect(problemOf(() => parseCollection(JSON.stringify({ format: "dovetail-design" })))).toMatch(
      /^format: expected "dovetail-designs", got "dovetail-design"$/,
    );
    expect(
      problemOf(() => parseCollection(file([]).replace('"version":1', '"version":2'))),
    ).toMatch(/^version: expected 1, got 2$/);
    expect(
      problemOf(() => parseCollection(JSON.stringify({ format: "dovetail-designs", version: 1 }))),
    ).toMatch(/^designs: required$/);
    expect(problemOf(() => parseCollection(file([]).replace("}", ',"extra":1}')))).toMatch(
      /^extra: unknown field$/,
    );
    expect(problemOf(() => parseCollection(file([3])))).toMatch(
      /^designs\.0: expected an object, got 3$/,
    );
    expect(problemOf(() => parseCollection(file([{ name: "A", updated: UPDATED }])))).toMatch(
      /^designs\.0\.document: required$/,
    );
    expect(problemOf(() => parseCollection(file([{ updated: UPDATED, document }])))).toMatch(
      /^designs\.0\.name: required$/,
    );
    expect(
      problemOf(() => parseCollection(file([{ name: "A", updated: "soon", document }]))),
    ).toMatch(/^designs\.0\.updated: expected a date and time, got "soon"$/);
    expect(
      problemOf(() =>
        parseCollection(file([{ name: "A", updated: UPDATED, document, color: "red" }])),
      ),
    ).toMatch(/^designs\.0\.color: unknown field$/);
    expect(
      problemOf(() =>
        parseCollection(
          file([{ name: "A", updated: UPDATED, document: { ...document, width: "x" } }]),
        ),
      ),
    ).toMatch(/^designs\.0\.document\.width: /);
  });
});
