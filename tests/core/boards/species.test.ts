import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { SPECIES } from "../../../src/core/boards/species";
import { speciesColor } from "../../../src/core/boards/species";
import { speciesName } from "../../../src/core/boards/species";

describe("speciesName", () => {
  it("names each wood for the screen, and leaves a color as given", () => {
    expect(speciesName("maple")).toBe("Maple");
    expect(speciesName("Mahogany")).toBe("Mahogany/Sapele");
    expect(speciesName("#3b5b7a")).toBe("#3b5b7a");
  });

  it("knows only the woods, not names every object has", () => {
    expect(speciesName("constructor")).toBe("constructor");
    expect(() => speciesColor("toString")).toThrow(/^unknown species "toString"/);
  });
});

describe("speciesColor", () => {
  it("knows species in any case", () => {
    expect(speciesColor("Walnut")).toBe(SPECIES.walnut.color);
  });

  it("normalizes hex colors", () => {
    expect(speciesColor("#AABBCC")).toBe("#aabbcc");
  });

  it("lists the choices for an unknown species", () => {
    expect(() => speciesColor("zebrawood")).toThrow(
      /unknown species "zebrawood"; use one of ash, .*maple.* or a #rrggbb color/,
    );
  });
});
