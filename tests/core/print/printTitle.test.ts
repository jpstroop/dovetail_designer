import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import { printTitle } from "../../../src/core/print/printTitle";
import type { Joint } from "../../../src/core/joint/joint";
import { halfTailJoint } from "../../support/makeDesign";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";

describe("printTitle", () => {
  it("names a printed layout after its joint, layout and width", () => {
    expect(printTitle(makeDesign())).toBe("through-even-6in-layout");
    const lap: Joint = { type: "half_blind", lap: inches(0.25) };
    expect(printTitle(makeDesign({ joint: lap, layout: { type: "graduated" } }))).toBe(
      "half-blind-graduated-6in-layout",
    );
    expect(printTitle(makeDesign({ joint: { type: "mitered", top: inches(1) }, width: 5.5 }))).toBe(
      "mitered-even-5.5in-layout",
    );
    expect(printTitle(makeDesign({ units: "mm", width: 150 / CONFIG.inch }))).toBe(
      "through-even-150mm-layout",
    );
  });

  it("hyphenates a mitered half-blind joint and names a mitered joint's style only when it isn't the default", () => {
    const halfTail = makeDesign({
      joint: { type: "mitered_half_blind" },
      layout: { type: "random" },
    });
    expect(printTitle(halfTail)).toBe("mitered-half-blind-random-6in-layout");
    const named = makeDesign({ joint: { type: "mitered", top: 10, miterStyle: "half_pin" } });
    expect(printTitle(named)).toBe("mitered-even-6in-layout");
    const ends = makeDesign({
      joint: { type: "mitered_half_blind", top: 10, topStyle: "half_tail" },
    });
    expect(printTitle(ends)).toBe("mitered-half-blind-even-6in-layout");
  });

  it("hyphenates a secret mitered joint", () => {
    const secret = makeDesign({ joint: { type: "secret_mitered", lap: inches(0.1875) } });
    expect(printTitle({ ...secret, layout: { type: "even" } })).toBe(
      "secret-mitered-even-6in-layout",
    );
  });

  it("names half tails beside the miters", () => {
    expect(printTitle(makeDesign({ joint: halfTailJoint(true, false) }))).toBe(
      "mitered-half-tail-even-6in-layout",
    );
  });
});
