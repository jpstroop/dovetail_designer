import type { Design } from "../../../src/core/design/design";
import type { WizardState } from "../../../src/ui/wizard/wizardState";
import { currentStep } from "../../../src/ui/wizard/wizardState";
import { finished } from "../../../src/ui/wizard/wizardState";
import { nextStep } from "../../../src/ui/wizard/wizardState";
import { offered } from "../../../src/ui/wizard/wizardState";
import { wizardDesign } from "../../../src/ui/wizard/wizardState";

/** Answers the wizard from `answers` by question, taking the offer for the rest, to the end. */
export function drive(
  start: WizardState,
  answers: Readonly<Record<string, string>>,
): { readonly design: Design; readonly asked: ReadonlyArray<string> } {
  let state = start;
  const asked: Array<string> = [];
  while (!finished(state)) {
    const step = currentStep(state);
    if (step === undefined) break;
    asked.push(step.id);
    const answer = step.kind === "summary" ? "" : (answers[step.id] ?? offered(state, step));
    const next = nextStep(state, answer);
    if (next.problem !== undefined) throw new Error(`${step.id}: ${next.problem}`);
    state = next;
  }
  return { design: wizardDesign(state), asked };
}
