import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { designFileName } from "../../../src/core/design/designFileName";
import { nameFileName } from "../../../src/core/design/designFileName";
import type { Joint } from "../../../src/core/joint/joint";
import { halfTailJoint } from "../../makeDesign";
import { inches } from "../../makeDesign";
import { makeDesign } from "../../makeDesign";

describe("designFileName", () => {
  it("names a design after its joint, layout and width", () => {
    expect(designFileName(makeDesign())).toBe("through-even-6in.json");
    const lap: Joint = { type: "half_blind", lap: inches(0.25) };
    expect(designFileName(makeDesign({ joint: lap, layout: { type: "graduated" } }))).toBe(
      "half-blind-graduated-6in.json",
    );
    expect(
      designFileName(makeDesign({ joint: { type: "mitered", top: inches(1) }, width: 5.5 })),
    ).toBe("mitered-even-5.5in.json");
    expect(designFileName(makeDesign({ units: "mm", width: 150 / 25.4 }))).toBe(
      "through-even-150mm.json",
    );
  });

  it("hyphenates a mitered half-blind joint and names a mitered joint's style only when it isn't the default", () => {
    const halfTail = makeDesign({
      joint: { type: "mitered_half_blind" },
      layout: { type: "random" },
    });
    expect(designFileName(halfTail)).toBe("mitered-half-blind-random-6in.json");
    const named = makeDesign({ joint: { type: "mitered", top: 10, miterStyle: "half_pin" } });
    expect(designFileName(named)).toBe("mitered-even-6in.json");
    const ends = makeDesign({
      joint: { type: "mitered_half_blind", top: 10, topStyle: "half_tail" },
    });
    expect(designFileName(ends)).toBe("mitered-half-blind-even-6in.json");
  });

  it("hyphenates a secret mitered joint", () => {
    const secret = makeDesign({ joint: { type: "secret_mitered", lap: inches(0.1875) } });
    expect(designFileName({ ...secret, layout: { type: "even" } })).toBe(
      "secret-mitered-even-6in.json",
    );
  });

  it("names half tails beside the miters", () => {
    expect(designFileName(makeDesign({ joint: halfTailJoint(true, false) }))).toBe(
      "mitered-half-tail-even-6in.json",
    );
  });
});

describe("nameFileName", () => {
  it("makes a file name of lowercase letters, digits and hyphens", () => {
    expect(nameFileName("Blanket chest corners")).toBe("blanket-chest-corners.json");
    expect(nameFileName("Through, 5 tails")).toBe("through-5-tails.json");
    expect(nameFileName("  Crème brûlée (2)! ")).toBe("creme-brulee-2.json");
  });

  it("falls back to a plain name when nothing is left", () => {
    expect(nameFileName("“…”")).toBe("dovetail-design.json");
  });
});
