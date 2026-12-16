import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { newDesign } from "../../../src/core/design/design";
import { wizardSummary } from "../../../src/core/wizard/wizardSummary";
import { inches } from "../../support/makeDesign";

const START = newDesign(inches(6), "in");

function lines(design: Design): ReadonlyArray<string> {
  return wizardSummary(design).map(({ screen, label, text }) => `${screen} ${label}: ${text}`);
}

describe("wizardSummary", () => {
  it("sums up the joint, size, boards and layout, each with its screen", () => {
    expect(lines({ ...START, layout: { type: "even", tails: 1 } })).toEqual([
      "joint Joint: Through",
      "size Size: 6″ wide, 1:7 slope",
      "size Boards: Tail board: 3⁄4″ thick, ash; Pin board: 3⁄4″ thick, walnut",
      "layout Layout: Even, 1 tail",
    ]);
  });

  it("says each joint's sizes, and any proud and chamfer", () => {
    const joint = (design: Design): string => wizardSummary(design)[0]?.text ?? "";
    expect(joint({ ...START, joint: { type: "half_blind", lap: inches(3 / 16) } })).toBe(
      "Half-blind, 3⁄16″ lap",
    );
    expect(joint({ ...START, joint: { type: "secret_mitered", lap: inches(1 / 4) } })).toBe(
      "Secret mitered, 1⁄4″ lap on each board",
    );
    expect(joint({ ...START, joint: { type: "mitered", bottom: 10 } })).toBe(
      "Mitered at the bottom corner",
    );
    expect(joint({ ...START, joint: { type: "mitered", top: 10 } })).toBe(
      "Mitered at the top corner",
    );
    expect(
      joint({ ...START, joint: { type: "mitered", top: 10, bottom: 10, miterStyle: "half_tail" } }),
    ).toBe("Mitered at both corners, half tails beside the miters");
    expect(joint({ ...START, joint: { type: "mitered_half_blind" } })).toBe(
      "Mitered half-blind, butt ends",
    );
    expect(
      joint({
        ...START,
        joint: { type: "mitered_half_blind", bottom: 10, bottomStyle: "half_tail" },
      }),
    ).toBe("Mitered half-blind, top butt, bottom half-tail miter");
    expect(joint({ ...START, proud: inches(1 / 16), chamfer: inches(1 / 32) })).toBe(
      "Through, 1⁄16″ proud, ends chamfered 1⁄32″",
    );
    expect(joint({ ...START, proud: inches(1 / 16), chamfer: 0 })).toBe("Through, 1⁄16″ proud");
  });

  it("counts the layout's tails", () => {
    const layout = wizardSummary({ ...START, layout: { type: "graduated", tails: 4 } })[3];
    expect(layout?.text).toBe("Graduated, 4 tails");
  });
});
