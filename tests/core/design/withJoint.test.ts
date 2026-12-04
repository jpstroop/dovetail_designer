import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { withJoint } from "../../../src/core/design/withJoint";
import type { Joint } from "../../../src/core/joint/joint";
import { makeDesign } from "../../makeDesign";

const BOTH: Joint = { type: "mitered", top: 10, bottom: 10, miterStyle: "half_tail" };
const TOP: Joint = { type: "mitered", top: 10, miterStyle: "half_tail" };

function custom(joint: Joint, tailWeights?: ReadonlyArray<number>): Design {
  return makeDesign({ joint, layout: { type: "custom", pinWidths: [8, 8, 8], tailWeights } });
}

describe("withJoint", () => {
  it("sets the joint of a design without custom weights", () => {
    expect(withJoint(makeDesign(), BOTH).joint).toBe(BOTH);
    const unweighted = custom({ type: "through" });
    expect(withJoint(unweighted, BOTH)).toEqual({ ...unweighted, joint: BOTH });
  });

  it("adds half the weight beside each new half tail", () => {
    const result = withJoint(custom({ type: "through" }, [4, 2]), BOTH);
    expect(result.joint).toBe(BOTH);
    expect(result.layout).toMatchObject({ tailWeights: [2, 4, 2, 1] });
  });

  it("drops the weights of half tails that go", () => {
    expect(withJoint(custom(BOTH, [2, 4, 2, 1]), TOP).layout).toMatchObject({
      tailWeights: [4, 2, 1],
    });
    expect(withJoint(custom(BOTH, [2, 4, 2, 1]), { type: "through" }).layout).toMatchObject({
      tailWeights: [4, 2],
    });
  });
});
