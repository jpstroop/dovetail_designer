import { attempt } from "../../core/attempt";
import { checkDesign } from "../../core/design/checkDesign";
import type { Design } from "../../core/design/design";
import { newDesign } from "../../core/design/design";
import { DesignError } from "../../core/designError";
import { evaluate } from "../../core/evaluate";
import { plainMessage } from "../problem";
import type { Question } from "./question";
import type { Step } from "./question";
import { wizardSteps } from "./steps";

interface Snapshot {
  /** The design before the current step. */
  readonly design: Design;
  /** The snapshot before the step before, back to the first. */
  readonly before: Snapshot | undefined;
}

/** Where the wizard is: the design so far, the answers typed and any problem with the last. */
export interface WizardState {
  readonly snapshot: Snapshot;
  /** The current step's place in the steps. */
  readonly index: number;
  /** Answers typed that differ from what was offered, by question, to offer again. */
  readonly typed: Readonly<Record<string, string>>;
  readonly problem: string | undefined;
}

/** A wizard at its first question, starting from a design of the given width and units. */
export function startWizard({ width, units }: Design): WizardState {
  return {
    snapshot: { design: newDesign(width, units), before: undefined },
    index: 0,
    typed: {},
    problem: undefined,
  };
}

/** The design so far. */
export function wizardDesign(state: WizardState): Design {
  return state.snapshot.design;
}

/** The current step, or undefined when every step is done. */
export function currentStep(state: WizardState): Step | undefined {
  return wizardSteps(state.snapshot.design)[state.index];
}

/** The answer to offer for a question: the one typed before, or the suggestion. */
export function offered(state: WizardState, question: Question): string {
  return state.typed[question.id] ?? question.initial(state.snapshot.design);
}

function advance(state: WizardState, design: Design, typed: WizardState["typed"]): WizardState {
  return {
    snapshot: { design, before: state.snapshot },
    index: state.index + 1,
    typed,
    problem: undefined,
  };
}

function problemWith(question: Question, design: Design): string | undefined {
  if (question.fits === true) {
    const evaluation = evaluate(design);
    return evaluation.kind === "failed" ? plainMessage(evaluation) : undefined;
  }
  const problem = attempt(() => {
    checkDesign(design);
  }, DesignError);
  return problem instanceof DesignError ? plainMessage(problem) : undefined;
}

function answered(state: WizardState, question: Question, answer: string): WizardState {
  const before = state.snapshot.design;
  const design = attempt(() => question.apply(before, answer), DesignError);
  if (design instanceof DesignError) return { ...state, problem: plainMessage(design) };
  const problem = problemWith(question, design);
  if (problem !== undefined) return { ...state, problem };
  const others = Object.fromEntries(
    Object.entries(state.typed).filter(([id]) => id !== question.id),
  );
  const offer = question.initial(before);
  const kept = answer.trim() === offer ? others : { ...others, [question.id]: answer };
  return advance(state, design, kept);
}

/**
 * Answers the current step and moves on, or stays with the problem when the answer can't be
 * read, breaks a rule or, for the fitted layout, doesn't fit.
 */
export function nextStep(state: WizardState, answer: string): WizardState {
  const step = currentStep(state);
  if (step === undefined) return state;
  if (step.kind === "summary") {
    const evaluation = evaluate(state.snapshot.design);
    if (evaluation.kind === "failed") return { ...state, problem: plainMessage(evaluation) };
    return advance(state, state.snapshot.design, state.typed);
  }
  return answered(state, step, answer);
}

/** Goes back to the step before, forgetting its answer; at the first step, stays. */
export function previousStep(state: WizardState): WizardState {
  const { before } = state.snapshot;
  if (before === undefined) return state;
  return { ...state, snapshot: before, index: state.index - 1, problem: undefined };
}

/** Goes back to the layout question, to choose the layout again. */
export function changeLayout(state: WizardState): WizardState {
  const step = currentStep(state);
  if (step?.id === "layout-type" || state.snapshot.before === undefined) return state;
  return changeLayout(previousStep(state));
}

/** Whether every step is done, so the design is ready. */
export function finished(state: WizardState): boolean {
  return currentStep(state) === undefined;
}
