import type { JSX } from "react";
import { useEffect } from "react";
import { useMemo } from "react";
import { useRef } from "react";
import type { Design } from "../../core/design/design";
import { designName } from "../../core/design/designName";
import { suggestions } from "../../core/design/suggestions";
import { evaluate } from "../../core/evaluate";
import type { DesignFieldsProps } from "../controls/designFieldsProps";
import { JointScreen } from "./JointScreen";
import { LayoutScreen } from "./LayoutScreen";
import { NameScreen } from "./NameScreen";
import { SizeScreen } from "./SizeScreen";
import type { Screen } from "./wizardState";
import type { WizardAction } from "./wizardState";
import type { WizardState } from "./wizardState";
import { nextScreen } from "./wizardState";
import { previousScreen } from "./wizardState";
import { SCREEN_TITLES } from "./wizardState";
import { SCREENS } from "./wizardState";

function ScreenFields({
  screen,
  design,
  suggestions: offered,
  evaluation,
  onChange,
  name,
  dispatch,
}: DesignFieldsProps & {
  readonly screen: Screen;
  readonly name: string;
  readonly dispatch: (action: WizardAction) => void;
}): JSX.Element {
  switch (screen) {
    case "joint":
      return (
        <JointScreen
          design={design}
          suggestions={offered}
          evaluation={evaluation}
          onChange={onChange}
        />
      );
    case "size":
      return (
        <SizeScreen
          design={design}
          suggestions={offered}
          evaluation={evaluation}
          onChange={onChange}
        />
      );
    case "layout":
      return (
        <LayoutScreen
          design={design}
          suggestions={offered}
          evaluation={evaluation}
          onChange={onChange}
        />
      );
    case "name":
      return (
        <NameScreen
          design={design}
          name={name}
          onName={(next) => {
            dispatch({ type: "name", name: next });
          }}
          onGo={(target) => {
            dispatch({ type: "go", screen: target });
          }}
        />
      );
  }
}

function WizardActions({
  screen,
  ready,
  dispatch,
  onCreate,
}: {
  readonly screen: Screen;
  readonly ready: boolean;
  readonly dispatch: (action: WizardAction) => void;
  readonly onCreate: () => void;
}): JSX.Element {
  return (
    <div className="wizard-actions">
      <button
        type="button"
        className="dtaw-button"
        disabled={screen === "joint"}
        onClick={() => {
          dispatch({ type: "go", screen: previousScreen(screen) });
        }}
      >
        Back
      </button>
      {screen === "name" ? (
        <button
          type="button"
          className="dtaw-button dtaw-button-primary"
          disabled={!ready}
          onClick={onCreate}
        >
          Create design
        </button>
      ) : (
        <button
          type="button"
          className="dtaw-button dtaw-button-primary"
          disabled={!ready}
          onClick={() => {
            dispatch({ type: "go", screen: nextScreen(screen) });
          }}
        >
          Next
        </button>
      )}
    </div>
  );
}

/**
 * The New design wizard: four screens, for the joint, the size and boards, the layout and the
 * name. Every field starts with its suggestion and shows only while it applies. Next waits for a
 * layout that works, and Create design gives `onFinish` the design and its name.
 */
export function Wizard({
  state,
  dispatch,
  onFinish,
}: {
  readonly state: WizardState;
  readonly dispatch: (action: WizardAction) => void;
  readonly onFinish: (design: Design, name: string) => void;
}): JSX.Element {
  const { screen, design } = state;
  const number = SCREENS.indexOf(screen) + 1;
  const evaluation = useMemo(() => evaluate(design), [design]);
  const offered = useMemo(() => suggestions(design, evaluation), [design, evaluation]);
  const name = state.name ?? designName(design);
  const heading = useRef<HTMLHeadingElement>(null);
  const shownScreen = useRef(screen);
  useEffect(() => {
    if (shownScreen.current === screen) {
      return;
    }
    shownScreen.current = screen;
    if (screen !== "name") {
      heading.current?.focus();
    }
  }, [screen]);
  const blocked = screen === "layout" && evaluation.kind === "failed";
  return (
    <div className="wizard">
      <ol className="wizard-steps" aria-label="Steps">
        {SCREENS.map((item) => (
          <li key={item} aria-current={item === screen ? "step" : undefined}>
            {SCREEN_TITLES[item]}
          </li>
        ))}
      </ol>
      <h3 ref={heading} className="wizard-title" tabIndex={-1}>
        Step {number} of {SCREENS.length}: {SCREEN_TITLES[screen]}
      </h3>
      <div className="wizard-step group">
        <ScreenFields
          screen={screen}
          design={design}
          suggestions={offered}
          evaluation={evaluation}
          onChange={(next) => {
            dispatch({ type: "design", design: next });
          }}
          name={name}
          dispatch={dispatch}
        />
      </div>
      <WizardActions
        screen={screen}
        ready={screen === "name" ? name.trim() !== "" : !blocked}
        dispatch={dispatch}
        onCreate={() => {
          onFinish(design, name.trim());
        }}
      />
    </div>
  );
}
