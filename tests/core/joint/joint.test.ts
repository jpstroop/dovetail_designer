import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { defaultMiterStyle } from "../../../src/core/joint/joint";
import { hasMiter } from "../../../src/core/joint/joint";
import { miterStyleOf } from "../../../src/core/joint/joint";

describe("hasMiter", () => {
  it("is true only for the mitered joints", () => {
    expect(hasMiter({ type: "through" })).toBe(false);
    expect(hasMiter({ type: "half_blind", lap: 5 })).toBe(false);
    expect(hasMiter({ type: "mitered", top: 10 })).toBe(true);
    expect(hasMiter({ type: "mitered_half_blind" })).toBe(true);
  });
});

describe("miter styles", () => {
  it("default to a half pin for a mitered joint and a half tail for a mitered half-blind", () => {
    expect(defaultMiterStyle("mitered")).toBe("half_pin");
    expect(defaultMiterStyle("mitered_half_blind")).toBe("half_tail");
    expect(miterStyleOf({ type: "mitered", top: 10 })).toBe("half_pin");
    expect(miterStyleOf({ type: "mitered_half_blind" })).toBe("half_tail");
  });

  it("are kept when given", () => {
    expect(miterStyleOf({ type: "mitered", top: 10, miterStyle: "half_tail" })).toBe("half_tail");
    expect(miterStyleOf({ type: "mitered_half_blind", miterStyle: "half_pin" })).toBe("half_pin");
  });
});
