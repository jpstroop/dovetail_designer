import type { Design } from "../../core/design/design";
import { settle } from "../../core/design/design";
import { suggestions } from "../../core/design/suggestions";
import { BASIC_QUESTIONS } from "./basicQuestions";
import { JOINT_QUESTIONS } from "./jointQuestions";
import { layoutQuestions } from "./layoutQuestions";
import type { Question } from "./question";
import type { Step } from "./question";
import type { SummaryStep } from "./question";
import { lengthQuestion } from "./question";

const SUMMARY: SummaryStep = { kind: "summary", id: "summary" };

const CHAMFER: Question = lengthQuestion({
  id: "chamfer",
  prompt: "Chamfer around the proud ends, 45° (0 for none)",
  fits: true,
  applies: (design) => settle(design).proud > 0,
  offer: (design) => suggestions(design).chamfer ?? 0,
  get: () => undefined,
  set: (design, chamfer) => ({ ...design, chamfer }),
  optional: true,
});

/**
 * The wizard's steps for a design, in order, as its answers so far decide them: units, width,
 * boards and slope; the joint and its sizes; the proud; the layout and its questions; the fitted
 * layout to use or change; and a chamfer when the ends stand proud.
 */
export function wizardSteps(design: Design): ReadonlyArray<Step> {
  const questions = [...BASIC_QUESTIONS, ...JOINT_QUESTIONS, ...layoutQuestions(design)];
  const steps: ReadonlyArray<Step> = [...questions, SUMMARY, CHAMFER];
  return steps.filter((step) => step.kind === "summary" || (step.applies?.(design) ?? true));
}
