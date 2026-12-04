import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { newDesign } from "../../../src/core/design/design";
import { JOINT_QUESTIONS } from "../../../src/ui/wizard/jointQuestions";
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

  it("puts a half pin beside the miters unless asked for a half tail", () => {
    const halfPin = drive(start, { "joint-type": "mitered", "miter-corners": "both" });
    expect(halfPin.asked).toContain("beside-miter");
    expect(halfPin.design.joint).toMatchObject({ miterStyle: undefined });
    const halfTail = drive(start, {
      "joint-type": "mitered",
      "miter-corners": "both",
      "beside-miter": "half_tail",
    });
    expect(halfTail.design.joint).toEqual({
      type: "mitered",
      bottom: inches(3 / 4),
      top: inches(3 / 4),
      miterStyle: "half_tail",
    });
    expect(halfTail.design.layout).toEqual({ type: "even" });
  });

  it("asks what sits beside the miter right after the miters, and only for a mitered joint", () => {
    const { asked } = drive(start, { "joint-type": "mitered" });
    const at = asked.indexOf("beside-miter");
    expect(asked[at - 1]).toBe("miter-bottom");
    expect(drive(start, {}).asked).not.toContain("beside-miter");
  });

  it("makes any joint mitered when told to put half tails beside its miters", () => {
    const question = JOINT_QUESTIONS.find((item) => item.id === "beside-miter");
    const design = newDesign(inches(6), "in");
    expect(question?.apply(design, "half_tail").joint).toEqual({
      type: "mitered",
      miterStyle: "half_tail",
    });
  });
});
