import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { newDesign } from "../../../src/core/design/design";
import { startWizard } from "../../../src/ui/wizard/wizardState";
import { inches } from "../../makeDesign";
import { drive } from "./drive";

const start = startWizard(newDesign(inches(6), "in"));

describe("the joint questions", () => {
  it("asks for a lap on a half-blind joint", () => {
    const { design, asked } = drive(start, { "joint-type": "half_blind", lap: "1/4" });
    expect(design.joint).toEqual({ type: "half_blind", lap: inches(1 / 4) });
    expect(asked).toContain("lap");
    expect(asked).not.toContain("miter-corners");
  });

  it("miters the bottom corner by default", () => {
    const { design, asked } = drive(start, { "joint-type": "mitered" });
    expect(design.joint).toEqual({ type: "mitered", bottom: inches(3 / 4), top: undefined });
    expect(asked).toContain("miter-bottom");
    expect(asked).not.toContain("miter-top");
  });

  it("miters the top corner alone", () => {
    const { design } = drive(start, { "joint-type": "mitered", "miter-corners": "top" });
    expect(design.joint).toEqual({ type: "mitered", bottom: undefined, top: inches(3 / 4) });
  });

  it("miters both corners, offering the top from the bottom's answer", () => {
    const { design } = drive(start, {
      "joint-type": "mitered",
      "miter-corners": "both",
      "miter-bottom": "1/2",
    });
    expect(design.joint).toEqual({ type: "mitered", bottom: inches(1 / 2), top: inches(3 / 4) });
  });

  it("offers the miter corners already chosen when going back", () => {
    const narrow = startWizard(newDesign(inches(2), "in"));
    const { design } = drive(narrow, {
      "joint-type": "mitered",
      "miter-corners": "both",
      "miter-bottom": "1/4",
    });
    expect(design.joint).toEqual({ type: "mitered", bottom: inches(1 / 4), top: inches(7 / 16) });
  });
});
