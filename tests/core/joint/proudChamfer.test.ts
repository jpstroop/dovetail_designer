import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { settle } from "../../../src/core/design/design";
import type { Joint } from "../../../src/core/joint/joint";
import { jointFrame } from "../../../src/core/joint/jointFrame";
import { jointLayoutDefaults } from "../../../src/core/joint/fitJoint";
import type { ProudChamfer } from "../../../src/core/joint/proudChamfer";
import { proudChamfer } from "../../../src/core/joint/proudChamfer";
import type { Layout } from "../../../src/core/layout/layout";
import { planLayout } from "../../../src/core/layout/layoutPlan";
import { resolvePins } from "../../../src/core/layout/pinLayout";
import { slopeInset } from "../../../src/core/units/slope";
import { inches } from "../../support/makeDesign";
import { halfTailJoint } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";

const WIDE: Layout = { type: "even", pinWidth: inches(0.5), endPins: "full" };
const NARROW: Layout = { type: "even", pinWidth: inches(0.375) };
const LAP: Joint = { type: "half_blind", lap: inches(0.1875) };

function chamfered(design: Design): ProudChamfer {
  const settled = settle(design);
  const frame = jointFrame(settled);
  const defaults = jointLayoutDefaults(settled, frame);
  const layout = resolvePins(
    planLayout(settled.layout, defaults),
    {
      start: frame.spanStart,
      end: frame.spanEnd,
      inset: slopeInset(settled.slope, settled.pinBoard.thickness - frame.tailStart),
      cutInset: defaults.cutInset,
    },
    settled.units,
  );
  return proudChamfer(settled, frame, layout);
}

function chamfer(design: Design): number {
  return chamfered(design).chamfer;
}

describe("proudChamfer", () => {
  it("is nothing when nothing stands proud, and suggests nothing", () => {
    expect(chamfered(makeDesign())).toEqual({ chamfer: 0, suggestedChamfer: 0 });
  });

  it("suggests the chamfer that fits, whether one is given or not", () => {
    const left = chamfered(makeDesign({ proud: 0.125, layout: NARROW }));
    expect(left.chamfer).toBe(left.suggestedChamfer);
    const given = chamfered(makeDesign({ proud: 0.125, layout: NARROW, chamfer: 1 / 64 }));
    expect(given.chamfer).toBeCloseTo(inches(1 / 64), 9);
    expect(given.suggestedChamfer).toBe(left.suggestedChamfer);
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

  const deepLap = (given?: number): Design =>
    makeDesign({
      joint: { type: "half_blind", lap: inches(0.7) },
      tailThickness: 0.75,
      proud: 0.25,
      ...(given === undefined ? {} : { chamfer: given }),
    });

  it("fits the pins' ends behind a deep lap", () => {
    expect(chamfer(deepLap())).toBeCloseTo(inches(1 / 64), 9);
  });

  it("names the pin board behind a deep lap a given chamfer doesn't fit", () => {
    expect(() => chamfer(deepLap(5 / 64))).toThrow(
      /^a 5⁄64″ chamfer doesn't fit the proud end of the pin board, which is ~3⁄64″ at its narrowest; use at most 1⁄64″$/,
    );
  });

  it("names a shallow lap a given chamfer doesn't fit", () => {
    const design = makeDesign({
      joint: { type: "half_blind", lap: inches(0.0625) },
      tailThickness: 0.75,
      proud: 0.25,
      chamfer: 1 / 16,
    });
    expect(() => chamfer(design)).toThrow(
      /^a 1⁄16″ chamfer doesn't fit the proud end of the lap, which is 1⁄16″ at its narrowest; use at most 1⁄64″$/,
    );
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

  const thin = (proud: number, given: number): Design =>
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
