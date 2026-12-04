import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { rounded } from "../../rounded";
import { newDesign } from "../../../src/core/design/design";
import { settle } from "../../../src/core/design/design";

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
  it("fills in 3⁄4″ maple tails and walnut pins, a 1:7 slope and no proud", () => {
    const thickness = 19.05;
    expect(rounded(settle(newDesign(152.4, "in")))).toEqual({
      units: "in",
      width: 152.4,
      slope: 7,
      proud: 0,
      chamfer: undefined,
      tailBoard: { thickness, species: "maple" },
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
});
