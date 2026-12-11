import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { MiteredHalfBlindJoint } from "../../../src/core/joint/joint";
import { JOINT_END_NAMES } from "../../../src/core/joint/joint";
import { JOINT_ENDS } from "../../../src/core/joint/joint";
import { endOf } from "../../../src/core/joint/joint";
import { withEnd } from "../../../src/core/joint/joint";
import type { Joint } from "../../../src/core/joint/joint";
import type { JointType } from "../../../src/core/joint/joint";
import { JOINT_TYPES } from "../../../src/core/joint/joint";
import { edgeMitered } from "../../../src/core/joint/joint";
import { keptMiterStyle } from "../../../src/core/joint/joint";
import { hasMiter } from "../../../src/core/joint/joint";
import { evenOnly } from "../../../src/core/joint/joint";
import { jointName } from "../../../src/core/joint/joint";
import { miterStyleOf } from "../../../src/core/joint/joint";
import { miteredCorners } from "../../../src/core/joint/joint";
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
    expect(miterStyleOf({ type: "mitered", top: 10 })).toBe("half_pin");
  });

  it("are kept when given, and left out when they are the default", () => {
    expect(miterStyleOf({ type: "mitered", top: 10, miterStyle: "half_tail" })).toBe("half_tail");
    expect(keptMiterStyle("half_pin")).toBeUndefined();
    expect(keptMiterStyle("half_tail")).toBe("half_tail");
  });
});

describe("edgeMitered", () => {
  it("is true for the joints that may carry a miter across an end", () => {
    expect(JOINT_TYPES.filter((type) => edgeMitered(jointOf(type)))).toEqual([
      "mitered",
      "mitered_half_blind",
    ]);
  });
});

describe("a mitered half-blind joint's ends", () => {
  it("are butt ends unless mitered, and half-pin miters unless they say", () => {
    const joint: MiteredHalfBlindJoint = {
      type: "mitered_half_blind",
      top: 10,
      bottom: 12,
      bottomStyle: "half_tail",
    };
    expect(endOf({ type: "mitered_half_blind" }, "top")).toBe("butt");
    expect(endOf(joint, "top")).toBe("half_pin");
    expect(endOf(joint, "bottom")).toBe("half_tail");
    expect(JOINT_ENDS.map((end) => JOINT_END_NAMES[end])).toEqual([
      "butt",
      "half-pin miter",
      "half-tail miter",
    ]);
  });

  it("change one at a time, keeping a width already set", () => {
    const joint: MiteredHalfBlindJoint = { type: "mitered_half_blind", top: 10 };
    expect(withEnd(joint, "top", "half_tail", 20)).toEqual({
      type: "mitered_half_blind",
      top: 10,
      topStyle: "half_tail",
    });
    expect(withEnd(joint, "bottom", "half_pin", 20)).toEqual({
      type: "mitered_half_blind",
      top: 10,
      bottom: 20,
      bottomStyle: undefined,
    });
    expect(withEnd(joint, "top", "butt", 20)).toEqual({
      type: "mitered_half_blind",
      top: undefined,
      topStyle: undefined,
    });
  });
});

function jointOf(type: JointType): Joint {
  switch (type) {
    case "half_blind":
    case "secret_mitered":
      return { type, lap: 5 };
    case "through":
    case "mitered":
    case "mitered_half_blind":
      return { type };
  }
}

describe("evenOnly", () => {
  it("is true only for a secret mitered joint", () => {
    expect(evenOnly({ type: "through" })).toBe(false);
    expect(evenOnly({ type: "half_blind", lap: 5 })).toBe(false);
    expect(evenOnly({ type: "mitered", top: 10 })).toBe(false);
    expect(evenOnly({ type: "mitered_half_blind" })).toBe(false);
    expect(evenOnly({ type: "secret_mitered", lap: 5 })).toBe(true);
  });
});

describe("miteredCorners", () => {
  it("names the corners that carry a miter", () => {
    expect(miteredCorners({ type: "mitered", bottom: 5 })).toBe("bottom");
    expect(miteredCorners({ type: "mitered", top: 5 })).toBe("top");
    expect(miteredCorners({ type: "mitered", top: 5, bottom: 5 })).toBe("both");
  });
});
