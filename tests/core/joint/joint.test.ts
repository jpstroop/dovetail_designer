import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { DEFAULT_MITER_STYLE } from "../../../src/core/joint/joint";
import { hasMiter } from "../../../src/core/joint/joint";
import { evenOnly } from "../../../src/core/joint/joint";
import { jointName } from "../../../src/core/joint/joint";
import { miterStyleOf } from "../../../src/core/joint/joint";
import { nothingProud } from "../../../src/core/joint/joint";

describe("hasMiter", () => {
  it("is true only for the mitered joints", () => {
    expect(hasMiter({ type: "through" })).toBe(false);
    expect(hasMiter({ type: "half_blind", lap: 5 })).toBe(false);
    expect(hasMiter({ type: "mitered", top: 10 })).toBe(true);
    expect(hasMiter({ type: "mitered_half_blind" })).toBe(true);
    expect(hasMiter({ type: "secret_mitered", lap: 5 })).toBe(true);
  });
});

describe("nothingProud", () => {
  it("is true only for the joints that show no end grain", () => {
    expect(nothingProud({ type: "through" })).toBe(false);
    expect(nothingProud({ type: "half_blind", lap: 5 })).toBe(false);
    expect(nothingProud({ type: "mitered", top: 10 })).toBe(false);
    expect(nothingProud({ type: "mitered_half_blind" })).toBe(true);
    expect(nothingProud({ type: "secret_mitered", lap: 5 })).toBe(true);
  });
});

describe("jointName", () => {
  it("names each joint for messages", () => {
    expect(jointName({ type: "through" })).toBe("a through joint");
    expect(jointName({ type: "half_blind", lap: 5 })).toBe("a half-blind joint");
    expect(jointName({ type: "mitered", top: 10 })).toBe("a mitered joint");
    expect(jointName({ type: "mitered_half_blind" })).toBe("a mitered half-blind joint");
    expect(jointName({ type: "secret_mitered", lap: 5 })).toBe("a secret mitered joint");
  });
});

describe("miter styles", () => {
  it("default to a half pin", () => {
    expect(DEFAULT_MITER_STYLE).toBe("half_pin");
    expect(miterStyleOf({ type: "mitered", top: 10 })).toBe("half_pin");
  });

  it("are kept when given", () => {
    expect(miterStyleOf({ type: "mitered", top: 10, miterStyle: "half_tail" })).toBe("half_tail");
  });
});

describe("evenOnly", () => {
  it("is true only for a secret mitered joint", () => {
    expect(evenOnly({ type: "through" })).toBe(false);
    expect(evenOnly({ type: "half_blind", lap: 5 })).toBe(false);
    expect(evenOnly({ type: "mitered", top: 10 })).toBe(false);
    expect(evenOnly({ type: "mitered_half_blind" })).toBe(false);
    expect(evenOnly({ type: "secret_mitered", lap: 5 })).toBe(true);
  });
});
