import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { newDesign } from "../../../src/core/design/design";
import type { Joint } from "../../../src/core/joint/joint";
import type { MiteredHalfBlindJoint } from "../../../src/core/joint/joint";
import type { MiteredJoint } from "../../../src/core/joint/joint";
import { JOINT_DETAILS } from "../../../src/core/questions/jointQuestions";
import { edgeQuestion } from "../../../src/core/questions/jointQuestions";
import { jointEndQuestion } from "../../../src/core/questions/jointQuestions";
import { jointQuestions } from "../../../src/core/questions/jointQuestions";
import { jointTypeQuestion } from "../../../src/core/questions/jointQuestions";
import { lapQuestion } from "../../../src/core/questions/jointQuestions";
import { miterStyleQuestion } from "../../../src/core/questions/jointQuestions";
import { miterWidthQuestion } from "../../../src/core/questions/jointQuestions";
import { miteredCornersQuestion } from "../../../src/core/questions/jointQuestions";
import type { ChoiceQuestion } from "../../../src/core/questions/question";
import { inches } from "../../support/makeDesign";
import { labelsOf } from "../../support/offered";
import { offered } from "../../support/offered";

const START = newDesign(inches(6), "in");

function withJointOf(joint: Joint): Design {
  return { ...START, joint };
}

function chosen<T extends string>(question: ChoiceQuestion<T>, value: T): Design | undefined {
  return question.choices.find((choice) => choice.value === value)?.choose();
}

describe("jointTypeQuestion", () => {
  it("offers each joint type with what it looks like, the default first", () => {
    const question = jointTypeQuestion(START);
    expect(question.label).toBe("Joint type");
    expect(question.chosen).toBe("through");
    expect(question.choices.map(({ value, label }) => `${value}: ${label}`)).toEqual([
      "through: Through",
      "half_blind: Half-blind",
      "mitered: Mitered",
      "mitered_half_blind: Mitered half-blind",
      "secret_mitered: Secret mitered",
    ]);
    expect(question.choices.map(({ detail }) => detail)).toEqual(Object.values(JOINT_DETAILS));
  });

  it("sets a chosen joint's sizes to their suggestions", () => {
    expect(chosen(jointTypeQuestion(START), "mitered")?.joint).toEqual({
      type: "mitered",
      bottom: inches(3 / 4),
    });
  });
});

describe("lapQuestion and edgeQuestion", () => {
  it("set a lap and a secret mitered joint's edge, which follows its suggestion", () => {
    const joint = { type: "secret_mitered", lap: inches(1 / 4) } as const;
    const design = withJointOf(joint);
    const lap = lapQuestion(design, joint);
    expect([lap.label, lap.quantity, lap.value, lap.fields]).toEqual([
      "Lap",
      "lap",
      inches(1 / 4),
      ["joint.lap"],
    ]);
    expect(lap.answer(5).joint).toEqual({ ...joint, lap: 5 });
    const edge = edgeQuestion(design, joint, offered(design));
    expect([edge.label, edge.quantity, edge.value]).toEqual([
      "Edge to first pin",
      "miter",
      undefined,
    ]);
    expect(edge.suggested?.suggestion).toBe(offered(design).edge);
    expect(edge.answer(9).joint).toEqual({ ...joint, edge: 9 });
    expect(edge.suggested?.reset.joint).toEqual({ ...joint, edge: undefined });
  });
});

describe("mitered joint questions", () => {
  const joint: MiteredJoint = { type: "mitered", bottom: 10 };
  const design = withJointOf(joint);

  it("size a miter only at an edge that is mitered", () => {
    expect(miterWidthQuestion(design, joint, "top")).toBeUndefined();
    const bottom = miterWidthQuestion(design, joint, "bottom");
    expect([bottom?.label, bottom?.value, bottom?.fields]).toEqual([
      "Bottom miter",
      10,
      ["joint.bottom"],
    ]);
    expect(bottom?.answer(12).joint).toEqual({ type: "mitered", bottom: 12 });
    expect(
      miterWidthQuestion(withJointOf({ ...joint, top: 8 }), { ...joint, top: 8 }, "top")?.label,
    ).toBe("Top miter");
  });

  it("choose the corners, a new miter taking its suggested width", () => {
    const corners = miteredCornersQuestion(design, joint, offered(design));
    expect(corners.chosen).toBe("bottom");
    expect(corners.choices.map(({ label }) => label)).toEqual(["Bottom", "Top", "Both"]);
    const top = offered(design).miter.top;
    expect(chosen(corners, "both")?.joint).toEqual({ type: "mitered", top, bottom: 10 });
    expect(chosen(corners, "top")?.joint).toEqual({ type: "mitered", top, bottom: undefined });
    const topOnly: MiteredJoint = { type: "mitered", top: 7 };
    const fromTop = miteredCornersQuestion(withJointOf(topOnly), topOnly, offered(design));
    expect(chosen(fromTop, "bottom")?.joint).toEqual({
      type: "mitered",
      top: undefined,
      bottom: offered(design).miter.bottom,
    });
  });

  it("choose what sits beside the miters, keeping only a style that isn't the default", () => {
    const style = miterStyleQuestion(design, joint);
    expect(style.chosen).toBe("half_pin");
    expect(style.choices.map(({ label }) => label)).toEqual(["Half-pin", "Half-tail"]);
    expect(chosen(style, "half_tail")?.joint).toEqual({ ...joint, miterStyle: "half_tail" });
    expect(chosen(style, "half_pin")?.joint).toEqual({ ...joint, miterStyle: undefined });
  });
});

describe("jointEndQuestion", () => {
  it("finishes an end as a butt or a miter, a new miter taking its suggested width", () => {
    const joint: MiteredHalfBlindJoint = { type: "mitered_half_blind" };
    const design = withJointOf(joint);
    const top = jointEndQuestion(design, joint, "top", offered(design));
    expect([top.label, top.chosen]).toEqual(["Top end", "butt"]);
    expect(top.choices.map(({ label }) => label)).toEqual([
      "Butt",
      "Half-pin miter",
      "Half-tail miter",
    ]);
    expect(chosen(top, "half_tail")?.joint).toEqual({
      type: "mitered_half_blind",
      top: offered(design).miter.top,
      topStyle: "half_tail",
    });
    expect(jointEndQuestion(design, joint, "bottom", offered(design)).label).toBe("Bottom end");
  });
});

describe("jointQuestions", () => {
  it("asks only the sizes each joint type takes, in order", () => {
    const labels = (joint: Joint): ReadonlyArray<string> =>
      labelsOf(jointQuestions(withJointOf(joint), offered(withJointOf(joint))));
    expect(labels({ type: "through" })).toEqual([]);
    expect(labels({ type: "half_blind", lap: 5 })).toEqual(["Lap"]);
    expect(labels({ type: "secret_mitered", lap: 5 })).toEqual(["Lap", "Edge to first pin"]);
    expect(labels({ type: "mitered", bottom: 10 })).toEqual([
      "Mitered corners",
      "Bottom miter",
      "Miter style",
    ]);
    expect(labels({ type: "mitered", top: 10, bottom: 10 })).toEqual([
      "Mitered corners",
      "Top miter",
      "Bottom miter",
      "Miter style",
    ]);
    expect(labels({ type: "mitered_half_blind", bottom: 10 })).toEqual([
      "Top end",
      "Bottom end",
      "Bottom miter",
    ]);
  });
});
