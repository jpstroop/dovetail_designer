import type { JSX } from "react";
import { useMemo } from "react";
import { useState } from "react";
import type { Design } from "../../core/design/design";
import { designName } from "../../core/design/designName";
import { evaluate } from "../../core/evaluate";
import { plainMessage } from "../problem";
import { PinTable } from "../summary/PinTable";
import type { Question } from "./question";
import type { WizardState } from "./wizardState";
import { changeLayout } from "./wizardState";
import { currentStep } from "./wizardState";
import { nextStep } from "./wizardState";
import { offered } from "./wizardState";
import { previousStep } from "./wizardState";
import { wizardDesign } from "./wizardState";

function Answer({
  question,
  value,
  onChange,
}: {
  readonly question: Question;
  readonly value: string;
  readonly onChange: (value: string) => void;
}): JSX.Element {
  switch (question.kind) {
    case "choice":
      return (
        <fieldset className="options">
          <legend>{question.prompt}</legend>
          {question.options.map((option) => (
            <label key={option.value} className="option">
              <input
                type="radio"
                name={question.id}
                value={option.value}
                checked={option.value === value}
                onChange={() => {
                  onChange(option.value);
                }}
              />
              <span className="option-label">{option.label}</span>
              {option.detail !== "" && <span className="option-detail">{option.detail}</span>}
            </label>
          ))}
        </fieldset>
      );
    case "text":
    case "color":
      return (
        <div className="answer">
          <label htmlFor="wizard-answer">{question.prompt}</label>
          <input
            id="wizard-answer"
            type={question.kind}
            autoComplete="off"
            spellCheck={false}
            value={value}
            onChange={(ev) => {
              onChange(ev.target.value);
            }}
          />
          {question.hint !== undefined && <p className="hint">{question.hint}</p>}
        </div>
      );
  }
}

function QuestionForm({
  state,
  question,
  onState,
}: {
  readonly state: WizardState;
  readonly question: Question;
  readonly onState: (state: WizardState) => void;
}): JSX.Element {
  const [answer, setAnswer] = useState(() => offered(state, question));
  return (
    <form
      className="wizard-step"
      onSubmit={(ev) => {
        ev.preventDefault();
        onState(nextStep(state, answer));
      }}
    >
      <Answer question={question} value={answer} onChange={setAnswer} />
      {state.problem !== undefined && (
        <p className="problem" role="alert">
          {state.problem}
        </p>
      )}
      <div className="wizard-actions">
        <button
          type="button"
          className="button"
          disabled={state.index === 0}
          onClick={() => {
            onState(previousStep(state));
          }}
        >
          Back
        </button>
        <button type="submit" className="button primary">
          Next
        </button>
      </div>
    </form>
  );
}

function SummaryForm({
  state,
  onState,
}: {
  readonly state: WizardState;
  readonly onState: (state: WizardState) => void;
}): JSX.Element {
  const design = wizardDesign(state);
  const evaluation = useMemo(() => evaluate(design), [design]);
  return (
    <div className="wizard-step">
      {evaluation.kind === "fitted" ? (
        <>
          <p>Here is the layout these answers make.</p>
          <PinTable summary={evaluation.summary} units={design.units} />
        </>
      ) : (
        <p className="problem" role="alert">
          That layout doesn’t work: {plainMessage(evaluation)}. Choose the layout again.
        </p>
      )}
      <div className="wizard-actions">
        <button
          type="button"
          className="button"
          onClick={() => {
            onState(changeLayout(state));
          }}
        >
          Change the layout
        </button>
        {evaluation.kind === "fitted" && (
          <button
            type="button"
            className="button primary"
            onClick={() => {
              onState(nextStep(state, ""));
            }}
          >
            Use this layout
          </button>
        )}
      </div>
    </div>
  );
}

function NameForm({
  state,
  onState,
  onFinish,
}: {
  readonly state: WizardState;
  readonly onState: (state: WizardState) => void;
  readonly onFinish: (design: Design, name: string) => void;
}): JSX.Element {
  const design = wizardDesign(state);
  const [name, setName] = useState(() => designName(design));
  const trimmed = name.trim();
  return (
    <form
      className="wizard-step"
      onSubmit={(ev) => {
        ev.preventDefault();
        onFinish(design, trimmed);
      }}
    >
      <div className="answer">
        <label htmlFor="wizard-name">Name</label>
        <input
          id="wizard-name"
          type="text"
          autoComplete="off"
          autoFocus
          value={name}
          onFocus={(ev) => {
            ev.currentTarget.select();
          }}
          onChange={(ev) => {
            setName(ev.target.value);
          }}
        />
      </div>
      <div className="wizard-actions">
        <button
          type="button"
          className="button"
          onClick={() => {
            onState(previousStep(state));
          }}
        >
          Back
        </button>
        <button type="submit" className="button primary" disabled={trimmed === ""}>
          Create design
        </button>
      </div>
    </form>
  );
}

/**
 * The new design wizard's questions, one at a time, each offering a suggestion worked out from
 * the answers before it, and last a name for the design, offering one taken from the joint. Calls
 * `onFinish` with the design and its name.
 */
export function Wizard({
  state,
  onState,
  onFinish,
}: {
  readonly state: WizardState;
  readonly onState: (state: WizardState) => void;
  readonly onFinish: (design: Design, name: string) => void;
}): JSX.Element {
  const step = currentStep(state);
  if (step === undefined) {
    return (
      <div className="wizard">
        <p className="wizard-count">Step {state.index + 1}</p>
        <NameForm state={state} onState={onState} onFinish={onFinish} />
      </div>
    );
  }
  return (
    <div className="wizard">
      <p className="wizard-count">Step {state.index + 1}</p>
      {step.kind === "summary" ? (
        <SummaryForm state={state} onState={onState} />
      ) : (
        <QuestionForm
          key={`${state.index} ${step.id}`}
          state={state}
          question={step}
          onState={onState}
        />
      )}
    </div>
  );
}
