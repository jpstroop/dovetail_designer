import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { withJoint } from "../../../src/core/design/withJoint";
import type { Joint } from "../../../src/core/joint/joint";
import { makeDesign } from "../../support/makeDesign";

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

  it("clears the proud and the chamfer for a mitered half-blind joint, where nothing stands proud", () => {
    const proud = { ...makeDesign({ proud: 0.0625, chamfer: 0.03125 }) };
    const joint: Joint = { type: "mitered_half_blind" };
    const result = withJoint(proud, joint);
    expect(result).toEqual({ ...proud, joint, proud: undefined, chamfer: undefined });
    expect(withJoint(proud, { type: "through" })).toMatchObject({ proud: proud.proud });
  });

  it("clears the proud and the chamfer for a secret mitered joint", () => {
    const proud = { ...makeDesign({ proud: 0.0625, chamfer: 0.03125 }) };
    const joint: Joint = { type: "secret_mitered", lap: 5 };
    expect(withJoint(proud, joint)).toEqual({
      ...proud,
      joint,
      proud: undefined,
      chamfer: undefined,
    });
  });

  it("turns any other layout into an even one for a secret mitered joint, keeping its tails", () => {
    const joint: Joint = { type: "secret_mitered", lap: 5 };
    expect(withJoint(custom({ type: "through" }, [4, 2]), joint).layout).toEqual({
      type: "even",
      tails: 2,
    });
    const graduated = makeDesign({
      layout: { type: "graduated", tails: 5, pinWidth: 4, endPins: "half" },
    });
    expect(withJoint(graduated, joint).layout).toEqual({ type: "even", tails: 5 });
    expect(withJoint(makeDesign({ layout: { type: "random" } }), joint).layout).toEqual({
      type: "even",
      tails: undefined,
    });
    const even = makeDesign({ layout: { type: "even", tails: 3, pinWidth: 6 } });
    expect(withJoint(even, joint).layout).toBe(even.layout);
  });

  it("adds a half tail beside each half-tail miter of a mitered half-blind joint", () => {
    const butt = withJoint(custom({ type: "through" }, [4, 2]), { type: "mitered_half_blind" });
    expect(butt.layout).toMatchObject({ tailWeights: [4, 2] });
    const result = withJoint(custom({ type: "through" }, [4, 2]), {
      type: "mitered_half_blind",
      top: 10,
      bottom: 10,
      topStyle: "half_tail",
      bottomStyle: "half_tail",
    });
    expect(result.layout).toMatchObject({ tailWeights: [2, 4, 2, 1] });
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
