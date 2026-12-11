import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { settle } from "../../../src/core/design/design";
import { edgeProblem } from "../../../src/core/design/jointRules";
import { jointLengths } from "../../../src/core/design/jointRules";
import { lapProblem } from "../../../src/core/design/jointRules";
import { DesignError } from "../../../src/core/design/designError";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";
import { secretJoint } from "../../support/makeDesign";
import { problemOf } from "../../support/problemOf";

describe("jointLengths", () => {
  it("gives each joint's lengths with their fields", () => {
    expect(jointLengths({ type: "through" })).toEqual([]);
    expect(jointLengths({ type: "half_blind", lap: 5 })).toEqual([[5, "joint.lap"]]);
    expect(jointLengths({ type: "mitered", top: 10 })).toEqual([
      [10, "joint.top"],
      [undefined, "joint.bottom"],
    ]);
    expect(jointLengths({ type: "mitered_half_blind", bottom: 8 })).toEqual([
      [undefined, "joint.top"],
      [8, "joint.bottom"],
    ]);
    expect(jointLengths({ type: "secret_mitered", lap: 5, edge: 12 })).toEqual([
      [5, "joint.lap"],
      [12, "joint.edge"],
    ]);
  });

  it("rejects a mitered joint with neither miter", () => {
    expect(problemOf(() => jointLengths({ type: "mitered" }))).toBe(
      "joint: a mitered joint needs a top miter, a bottom miter or both",
    );
  });
});

describe("lapProblem", () => {
  it("finds no problem with a joint without a lap, or a lap thinner than its boards", () => {
    expect(lapProblem(settle(makeDesign()))).toBeUndefined();
    const half = makeDesign({ joint: { type: "half_blind", lap: inches(0.25) } });
    expect(lapProblem(settle(half))).toBeUndefined();
    expect(lapProblem(settle(makeDesign({ joint: secretJoint() })))).toBeUndefined();
  });

  it("rejects a half-blind lap as thick as the pin board", () => {
    const thick = makeDesign({ joint: { type: "half_blind", lap: inches(0.75) } });
    const problem = lapProblem(settle(thick));
    expect(problem).toBeInstanceOf(DesignError);
    expect(problem?.message).toBe("lap (3⁄4″) must be thinner than the pin board (3⁄4″)");
    expect(problem?.field).toBeUndefined();
  });

  it("rejects a secret mitered lap as thick as the thinner board, naming the lap", () => {
    const problem = lapProblem(settle(makeDesign({ joint: secretJoint(0.75) })));
    expect(problem?.message).toMatch(/^lap \(3⁄4″\) must be thinner than the boards/);
    expect(problem?.field).toBe("joint.lap");
  });
});

describe("edgeProblem", () => {
  it("finds no problem without a secret mitered joint, or with room left", () => {
    expect(edgeProblem(settle(makeDesign()))).toBeUndefined();
    expect(edgeProblem(settle(makeDesign({ joint: secretJoint() })))).toBeUndefined();
  });

  it("rejects secret mitered edges that meet across the width", () => {
    const joint = { type: "secret_mitered", lap: inches(0.25), edge: inches(3) } as const;
    const problem = edgeProblem(settle(makeDesign({ joint })));
    expect(problem?.message).toBe("miters leave no width for the dovetails");
    expect(problem?.field).toBe("joint.edge");
  });
});
