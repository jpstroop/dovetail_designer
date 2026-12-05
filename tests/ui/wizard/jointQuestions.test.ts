import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import type { Design } from "../../../src/core/design/design";
import { newDesign } from "../../../src/core/design/design";
import type { Joint } from "../../../src/core/joint/joint";
import { JOINT_QUESTIONS } from "../../../src/ui/wizard/jointQuestions";
import { startWizard } from "../../../src/ui/wizard/wizardState";
import { inches } from "../../makeDesign";
import { drive } from "./drive";

const SECRET_LAP = CONFIG.boardThickness * CONFIG.secretLapRatio;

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

  it("leaves a joint without a miter as it is when given a miter style", () => {
    const question = JOINT_QUESTIONS.find((item) => item.id === "beside-miter");
    const design = newDesign(inches(6), "in");
    expect(question?.apply(design, "half_tail")).toEqual(design);
    expect(question?.initial(design)).toBe("half_pin");
  });

  it("asks a mitered half-blind joint no miter questions and no proud", () => {
    const { design, asked } = drive(start, { "joint-type": "mitered_half_blind" });
    expect(design.joint).toEqual({ type: "mitered_half_blind" });
    expect(asked).not.toContain("beside-miter");
    expect(asked).not.toContain("miter-corners");
    expect(asked).not.toContain("miter-bottom");
    expect(asked).not.toContain("proud");
    expect(asked).not.toContain("chamfer");
  });

  it("asks a secret mitered joint for its lap and no miters, end pins or proud", () => {
    const { design, asked } = drive(start, { "joint-type": "secret_mitered", "secret-lap": "1/4" });
    expect(design.joint).toEqual({ type: "secret_mitered", lap: SECRET_LAP });
    expect(asked).toContain("secret-lap");
    expect(asked).not.toContain("lap");
    expect(asked).not.toContain("miter-corners");
    expect(asked).not.toContain("beside-miter");
    expect(asked).not.toContain("proud");
    expect(asked).not.toContain("chamfer");
    expect(asked).not.toContain("end-pins");
    expect(asked).not.toContain("end-pin-width");
  });

  it("asks a secret mitered joint's edge to first pin, half a tail until set", () => {
    const { design, asked } = drive(start, {
      "joint-type": "secret_mitered",
      "secret-lap": "1/4",
      "secret-edge": "3/4",
    });
    expect(asked).toContain("secret-edge");
    expect(asked).not.toContain("layout-type");
    expect(design.joint).toEqual({
      type: "secret_mitered",
      lap: SECRET_LAP,
      edge: inches(3 / 4),
    });
    const question = JOINT_QUESTIONS.find((item) => item.id === "secret-edge");
    expect(question?.prompt).toBe("Edge to first pin");
    expect(question?.hint).toBe(
      "How far the plain miter runs at each edge before the first pin, measured at the baseline.",
    );
    const joint: Joint = { type: "secret_mitered", lap: inches(1 / 4) };
    const shown = { ...newDesign(inches(6), "in"), joint };
    expect(question?.initial(shown)).toBe("9/16");
    expect(question?.apply(shown, "9/16").joint).toEqual(joint);
    expect(question?.apply(newDesign(inches(6), "in"), "1/2").joint).toEqual({ type: "through" });
  });

  it("turns a layout into an even one when the joint becomes secret mitered", () => {
    const graduated: Design = {
      ...newDesign(inches(6), "in"),
      layout: { type: "graduated", tails: 3 },
    };
    const question = JOINT_QUESTIONS.find((item) => item.id === "joint-type");
    expect(question?.apply(graduated, "secret_mitered").layout).toEqual({ type: "even", tails: 3 });
  });

  it("offers a third of the board for the secret mitered lap", () => {
    const question = JOINT_QUESTIONS.find((item) => item.id === "secret-lap");
    const joint: Joint = { type: "secret_mitered", lap: 1 };
    expect(question?.initial({ ...newDesign(inches(6), "in"), joint })).toBe("1/4");
  });

  it("leaves a mitered half-blind joint as it is when given a miter style", () => {
    const question = JOINT_QUESTIONS.find((item) => item.id === "beside-miter");
    const joint: Joint = { type: "mitered_half_blind" };
    const design = { ...newDesign(inches(6), "in"), joint };
    expect(question?.apply(design, "half_pin")).toEqual(design);
    expect(question?.initial(design)).toBe("half_pin");
  });

  it("reports boards of different thickness at the joint question for a mitered joint", () => {
    expect(() =>
      drive(start, { "tail-thickness": "1/2", "pin-thickness": "5/8", "joint-type": "mitered" }),
    ).toThrow(
      /^joint-type: A mitered joint needs both boards the same thickness; make the pin board 1⁄2″, like the tail board$/,
    );
  });

  it("makes a board left at its suggestion follow the other for a mitered half-blind joint", () => {
    const { design } = drive(start, {
      "tail-thickness": "1/2",
      "joint-type": "mitered_half_blind",
    });
    expect(design.pinBoard.thickness).toBeUndefined();
    expect(design.tailBoard.thickness).toBe(inches(1 / 2));
  });
});
