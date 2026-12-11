import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { rounded } from "../../support/rounded";
import { CONFIG } from "../../../src/core/config";
import type { Design } from "../../../src/core/design/design";
import { newDesign } from "../../../src/core/design/design";
import { settle } from "../../../src/core/design/design";
import { suggestedThickness } from "../../../src/core/design/design";

describe("newDesign", () => {
  it("sets only the width and units", () => {
    expect(newDesign(150, "mm")).toEqual({
      units: "mm",
      width: 150,
      tailBoard: {},
      pinBoard: {},
      joint: { type: "through" },
      layout: { type: "even" },
    });
  });
});

describe("settle", () => {
  it("fills in 3⁄4″ ash tails and walnut pins, a 1:7 slope and no proud", () => {
    const thickness = 19.05;
    expect(rounded(settle(newDesign(152.4, "in")))).toEqual({
      units: "in",
      width: 152.4,
      slope: 7,
      proud: 0,
      chamfer: undefined,
      tailBoard: { thickness, species: "ash" },
      pinBoard: { thickness, species: "walnut" },
      joint: { type: "through" },
      layout: { type: "even" },
    });
  });

  it("keeps what was set", () => {
    const settled = settle({
      ...newDesign(100, "mm"),
      slope: 8,
      proud: 2,
      chamfer: 1,
      tailBoard: { thickness: 12, species: "oak" },
    });
    expect(settled.slope).toBe(8);
    expect(settled.proud).toBe(2);
    expect(settled.chamfer).toBe(1);
    expect(settled.tailBoard).toEqual({ thickness: 12, species: "oak" });
  });

  it("gives a board left out the other's thickness when the joint has a miter", () => {
    const mitered: Design = { ...newDesign(100, "mm"), joint: { type: "mitered_half_blind" } };
    expect(settle({ ...mitered, tailBoard: { thickness: 12 } }).pinBoard.thickness).toBe(12);
    expect(settle({ ...mitered, pinBoard: { thickness: 16 } }).tailBoard.thickness).toBe(16);
    expect(settle(mitered).tailBoard.thickness).toBe(CONFIG.boardThickness);
    const through = settle({ ...newDesign(100, "mm"), tailBoard: { thickness: 12 } });
    expect(through.pinBoard.thickness).toBe(CONFIG.boardThickness);
  });
});

describe("suggestedThickness", () => {
  it("follows the other board only for a joint with a miter", () => {
    const design: Design = { ...newDesign(100, "mm"), joint: { type: "mitered", top: 10 } };
    expect(suggestedThickness(design, { thickness: 12 })).toBe(12);
    expect(suggestedThickness(design, {})).toBe(CONFIG.boardThickness);
    expect(suggestedThickness(newDesign(100, "mm"), { thickness: 12 })).toBe(CONFIG.boardThickness);
  });
});
