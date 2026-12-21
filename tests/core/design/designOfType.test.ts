import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { rounded } from "../../support/rounded";
import { jointOfType } from "../../../src/core/design/designOfType";
import { layoutOfType } from "../../../src/core/design/designOfType";
import type { Joint } from "../../../src/core/joint/joint";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";

describe("jointOfType", () => {
  it("sets the sizes a joint needs to their suggestions", () => {
    const design = makeDesign();
    expect(jointOfType(design, "through")).toEqual({ type: "through" });
    expect(rounded(jointOfType(design, "half_blind"))).toEqual(
      rounded({
        type: "half_blind",
        lap: inches(0.1875),
      }),
    );
    expect(rounded(jointOfType(makeDesign({ width: 2 }), "mitered"))).toEqual(
      rounded({
        type: "mitered",
        bottom: inches(0.5),
      }),
    );
    expect(jointOfType(design, "mitered_half_blind")).toEqual({ type: "mitered_half_blind" });
    expect(rounded(jointOfType(design, "secret_mitered"))).toEqual(
      rounded({ type: "secret_mitered", lap: inches(0.25) }),
    );
  });
});

describe("layoutOfType", () => {
  it("leaves a spaced layout to its defaults", () => {
    expect(layoutOfType(makeDesign(), "graduated")).toEqual({ type: "graduated" });
  });

  it("gives a custom layout every pin", () => {
    const pin = inches(0.375);
    expect(layoutOfType(makeDesign(), "custom")).toEqual({
      type: "custom",
      pinWidths: [pin / 2, pin, pin, pin, pin / 2],
    });
  });

  it("gives a half-blind or mitered half-blind custom layout full end pins", () => {
    const pin = inches(0.375);
    for (const joint of [
      { type: "half_blind", lap: inches(0.25) },
      { type: "mitered_half_blind" },
    ] as const) {
      expect(layoutOfType(makeDesign({ joint }), "custom")).toEqual({
        type: "custom",
        pinWidths: [pin, pin, pin, pin, pin],
      });
    }
  });

  it("makes a custom layout's pins beside half tails full pins", () => {
    const pin = inches(0.375);
    const joint: Joint = { type: "mitered", bottom: inches(0.75), miterStyle: "half_tail" };
    expect(layoutOfType(makeDesign({ joint }), "custom")).toEqual({
      type: "custom",
      pinWidths: [pin, pin, pin, pin / 2],
    });
    expect(layoutOfType(makeDesign({ width: 1 }), "custom")).toEqual({
      type: "custom",
      pinWidths: [pin / 2, pin / 2],
    });
  });
});
