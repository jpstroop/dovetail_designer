import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { designFileName } from "../../../src/core/design/designFileName";
import type { Joint } from "../../../src/core/joint/joint";
import { halfTailJoint } from "../../makeDesign";
import { inches } from "../../makeDesign";
import { makeDesign } from "../../makeDesign";

describe("designFileName", () => {
  it("names a design after its joint, layout and width", () => {
    expect(designFileName(makeDesign())).toBe("through-even-6in.json");
    const lap: Joint = { type: "half_blind", lap: inches(0.25) };
    expect(designFileName(makeDesign({ joint: lap, layout: { type: "london" } }))).toBe(
      "half-blind-london-6in.json",
    );
    expect(
      designFileName(makeDesign({ joint: { type: "mitered", top: inches(1) }, width: 5.5 })),
    ).toBe("mitered-even-5.5in.json");
    expect(designFileName(makeDesign({ units: "mm", width: 150 / 25.4 }))).toBe(
      "through-even-150mm.json",
    );
  });

  it("names half tails beside the miters", () => {
    expect(designFileName(makeDesign({ joint: halfTailJoint(true, false) }))).toBe(
      "mitered-half-tail-even-6in.json",
    );
  });
});
