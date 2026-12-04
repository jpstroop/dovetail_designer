import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { newDesign } from "../../../src/core/design/design";
import { changeLayout } from "../../../src/ui/wizard/wizardState";
import { currentStep } from "../../../src/ui/wizard/wizardState";
import { finished } from "../../../src/ui/wizard/wizardState";
import { nextStep } from "../../../src/ui/wizard/wizardState";
import { offered } from "../../../src/ui/wizard/wizardState";
import { previousStep } from "../../../src/ui/wizard/wizardState";
import { startWizard } from "../../../src/ui/wizard/wizardState";
import { wizardDesign } from "../../../src/ui/wizard/wizardState";
import type { WizardState } from "../../../src/ui/wizard/wizardState";
import { inches } from "../../makeDesign";
import { drive } from "./drive";

const START = startWizard({ ...newDesign(inches(6), "in"), slope: 5 });

function upTo(state: WizardState, id: string, answers: Readonly<Record<string, string>> = {}) {
  let at = state;
  for (let step = currentStep(at); step !== undefined && step.id !== id; step = currentStep(at)) {
    at = nextStep(at, step.kind === "summary" ? "" : (answers[step.id] ?? offered(at, step)));
  }
  return at;
}

describe("the wizard", () => {
  it("starts afresh from the width and units, at its first question", () => {
    expect(wizardDesign(START)).toEqual(newDesign(inches(6), "in"));
    expect(currentStep(START)?.id).toBe("units");
    expect(START.index).toBe(0);
  });

  it("leaves every accepted suggestion unset", () => {
    expect(drive(START, {}).design).toEqual(newDesign(inches(6), "in"));
  });

  it("makes a half-blind design with proud and a chamfer", () => {
    const { design, asked } = drive(START, { "joint-type": "half_blind", proud: "1/16" });
    expect(design.joint).toEqual({ type: "half_blind", lap: inches(3 / 16) });
    expect(design.proud).toBeCloseTo(inches(1 / 16));
    expect(design.chamfer).toBeUndefined();
    expect(asked.at(-1)).toBe("chamfer");
  });

  it("refuses an answer it can't read or that breaks a rule, and keeps the problem", () => {
    const atWidth = nextStep(START, "in");
    const bad = nextStep(atWidth, "wide");
    expect(bad.index).toBe(1);
    expect(bad.problem).toMatch(/^Cannot read "wide" as a length/);
    expect(nextStep(atWidth, "0").problem).toBe("Must be greater than zero");
    const atLap = upTo(START, "lap", { "joint-type": "half_blind" });
    expect(nextStep(atLap, "1").problem).toMatch(/must be thinner than the pin board/);
  });

  it("checks a chamfer by fitting the joint", () => {
    const atChamfer = upTo(START, "chamfer", { proud: "1/16" });
    expect(nextStep(atChamfer, "1/16").problem).toMatch(/must be less than the proud/);
    expect(nextStep(atChamfer, "1/32").problem).toBeUndefined();
  });

  it("goes back, forgetting the answer, and offers what was typed before", () => {
    expect(previousStep(START)).toBe(START);
    const atWidth = nextStep(START, "mm");
    const atTail = nextStep(atWidth, "200");
    expect(wizardDesign(atTail).width).toBe(200);
    const back = previousStep(atTail);
    expect(wizardDesign(back).width).toBeCloseTo(inches(6));
    const width = currentStep(back);
    expect(width?.kind === "text" && offered(back, width)).toBe("200");
    const again = nextStep(previousStep(nextStep(back, "152.4 mm")), "mm");
    const step = currentStep(again);
    expect(step?.kind === "text" && offered(again, step)).toBe("152.4 mm");
  });

  it("shows the layout, and goes back to the layout question to change it", () => {
    const atSummary = upTo(START, "summary");
    expect(currentStep(atSummary)?.kind).toBe("summary");
    const changed = changeLayout(atSummary);
    expect(currentStep(changed)?.id).toBe("layout-type");
    expect(changeLayout(changed)).toBe(changed);
    expect(changeLayout(START)).toBe(START);
  });

  it("won't use a layout that doesn't fit", () => {
    const atSummary = upTo(START, "summary", { tails: "20" });
    expect(nextStep(atSummary, "").problem).toMatch(/^Pins add up to/);
  });

  it("finishes, and then stays finished", () => {
    const done = upTo(START, "none");
    expect(finished(done)).toBe(true);
    expect(nextStep(done, "x")).toBe(done);
    expect(finished(START)).toBe(false);
  });
});
