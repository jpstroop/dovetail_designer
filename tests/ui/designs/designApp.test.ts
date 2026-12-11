import { DocumentError as UnreadableDocument } from "dtaw-storage";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { newDesign } from "../../../src/core/design/design";
import { serializeDocument } from "../../../src/core/document/writeDocument";
import { DESIGN_APP } from "../../../src/ui/designs/designApp";
import { START } from "../../../src/ui/state/designer";

describe("DESIGN_APP", () => {
  it("names the designer's designs and starts from the 6″ through joint", () => {
    expect(DESIGN_APP.namespace).toBe("dovetail-designer");
    expect(DESIGN_APP.words).toEqual({ singular: "design", plural: "designs" });
    expect(DESIGN_APP.defaults).toBe(START);
    expect(DESIGN_APP.suggestName).toBeUndefined();
  });

  it("writes and reads design documents", () => {
    const design = newDesign(100, "mm");
    const text = DESIGN_APP.codec.serialize(design);
    expect(text).toBe(serializeDocument(design));
    expect(DESIGN_APP.codec.parse(text)).toEqual(design);
  });

  it("writes and reads backups", () => {
    const entries = [{ name: "Box", saved: "2026-12-01T10:00:00.000Z", document: START }];
    expect(DESIGN_APP.backup.parse(DESIGN_APP.backup.serialize(entries))).toEqual(entries);
  });

  it.each([
    ["design that isn't JSON", (): unknown => DESIGN_APP.codec.parse("{"), /^not valid JSON/],
    [
      "design with a field of the wrong type",
      (): unknown =>
        DESIGN_APP.codec.parse('{"format": "dovetail-design", "version": 1, "width": true}'),
      /^width: /,
    ],
    [
      "backup that isn't an object",
      (): unknown => DESIGN_APP.backup.parse("[]"),
      /must be a JSON object/,
    ],
  ])("rejects a %s with saving's DocumentError, keeping the message", (_, read, message) => {
    expect(read).toThrow(UnreadableDocument);
    expect(read).toThrow(message);
  });
});
