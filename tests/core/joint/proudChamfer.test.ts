import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { settle } from "../../../src/core/design/design";
import type { Joint } from "../../../src/core/joint/joint";
import { halfTails } from "../../../src/core/joint/halfTails";
import { jointFrame } from "../../../src/core/joint/jointFrame";
import { proudChamfer } from "../../../src/core/joint/proudChamfer";
import type { Layout } from "../../../src/core/layout/layout";
import { layoutDefaults } from "../../../src/core/layout/layoutDefaults";
import { planLayout } from "../../../src/core/layout/layoutPlan";
import { resolvePins } from "../../../src/core/layout/pinLayout";
import { slopeInset } from "../../../src/core/units/slope";
import { inches } from "../../makeDesign";
import { halfTailJoint } from "../../makeDesign";
import { makeDesign } from "../../makeDesign";

const WIDE: Layout = { type: "even", pinWidth: inches(0.5), endPins: "full" };
const NARROW: Layout = { type: "even", pinWidth: inches(0.375) };
const LAP: Joint = { type: "half_blind", lap: inches(0.1875) };

function chamfer(design: Design): number {
  const settled = settle(design);
  const frame = jointFrame(settled);
  const depth = settled.pinBoard.thickness - frame.tailStart;
  const span = frame.spanEnd - frame.spanStart;
  const defaults = layoutDefaults(
    span,
    settled.pinBoard.thickness,
    settled.units,
    halfTails(settled.joint),
  );
  const layout = resolvePins(
    planLayout(settled.layout, defaults),
    frame.spanStart,
    frame.spanEnd,
    slopeInset(settled.slope, depth),
    slopeInset(settled.slope, depth + frame.tailProud),
    settled.units,
  );
  return proudChamfer(settled, frame, layout);
}

describe("proudChamfer", () => {
  it("is nothing when nothing stands proud", () => {
    expect(chamfer(makeDesign())).toBe(0);
  });

  it("is half the proud when that fits", () => {
    expect(chamfer(makeDesign({ proud: 0.25, layout: WIDE }))).toBeCloseTo(inches(1 / 8), 9);
    expect(chamfer(makeDesign({ proud: 0.1875, layout: WIDE }))).toBeCloseTo(inches(3 / 32), 9);
  });

  it("shrinks for narrow proud ends", () => {
    expect(chamfer(makeDesign({ proud: 0.125, layout: NARROW }))).toBeCloseTo(inches(1 / 32), 9);
  });

  it("stays inside a shallow proud", () => {
    expect(chamfer(makeDesign({ proud: 1 / 32, layout: WIDE }))).toBeCloseTo(inches(1 / 64), 9);
  });

  it("measures half-blind pins where they meet the lap", () => {
    const design = makeDesign({ joint: LAP, proud: 0.125, layout: NARROW });
    expect(chamfer(design)).toBeCloseTo(inches(3 / 64), 9);
  });

  it("uses a given chamfer that fits", () => {
    const design = makeDesign({ proud: 0.125, layout: WIDE, chamfer: 3 / 32 });
    expect(chamfer(design)).toBeCloseTo(inches(3 / 32), 9);
  });

  it("names the narrow end a given chamfer doesn't fit", () => {
    const design = makeDesign({ proud: 0.125, layout: NARROW, chamfer: 1 / 16 });
    expect(() => chamfer(design)).toThrow(
      /^a 1⁄16″ chamfer doesn't fit the proud end of pin 5, which is ~5⁄64″ at its narrowest; use at most 1⁄32″$/,
    );
  });

  it("rejects a given chamfer too deep for the proud", () => {
    const design = makeDesign({ proud: 1 / 16, layout: WIDE, chamfer: 15 / 256 });
    expect(() => chamfer(design)).toThrow(/doesn't fit inside the proud; use at most 3⁄64″$/);
  });

  it("measures proud tails too", () => {
    const design = makeDesign({
      proud: 0.125,
      layout: WIDE,
      tailThickness: 0.0625,
      chamfer: 1 / 32,
    });
    expect(() => chamfer(design)).toThrow(/proud end of the tail board/);
  });

  const thin = (proud: number, given: number) =>
    makeDesign({
      layout: { type: "custom", pinWidths: [inches(1), inches(1)] },
      tailThickness: 0.25,
      pinThickness: 0.25,
      proud,
      chamfer: given,
    });

  it("names the first of equally narrow ends", () => {
    expect(() => chamfer(thin(0.25, 0.125))).toThrow(
      /the proud end of the pin board, which is 1⁄4″/,
    );
  });

  it("names the proud when its limit is the same", () => {
    expect(() => chamfer(thin(0.125, 0.12))).toThrow(/inside the proud; use at most 7⁄64″$/);
  });

  it("counts half tails among the proud ends", () => {
    const design = makeDesign({
      joint: halfTailJoint(),
      layout: { type: "custom", pinWidths: [inches(0.5), inches(0.5)], tailWeights: [0.1, 1, 1] },
      proud: 0.125,
      chamfer: 3 / 32,
    });
    expect(() => chamfer(design)).toThrow(/the proud end of tail 1, which is/);
  });
});
