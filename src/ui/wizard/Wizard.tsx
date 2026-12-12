import type { JSX } from "react";
import { useEffect } from "react";
import { useMemo } from "react";
import { useRef } from "react";
import type { Design } from "../../core/design/design";
import { suggestions } from "../../core/design/suggestions";
import { evaluate } from "../../core/evaluate";
import type { DesignFieldsProps } from "../controls/designFieldsProps";
import { JointScreen } from "./JointScreen";
import { LayoutScreen } from "./LayoutScreen";
import { NameScreen } from "./NameScreen";
import { SizeScreen } from "./SizeScreen";
import { canGoOn } from "../../core/wizard/wizardScreens";
import { screenHeading } from "../../core/wizard/wizardScreens";
import type { WizardAction } from "../../core/wizard/wizardState";
import type { WizardScreen } from "../../core/wizard/wizardState";
import type { WizardState } from "../../core/wizard/wizardState";
import { nextScreen } from "../../core/wizard/wizardState";
import { previousScreen } from "../../core/wizard/wizardState";
import { SCREEN_TITLES } from "../../core/wizard/wizardState";
import { WIZARD_SCREENS } from "../../core/wizard/wizardState";
import { wizardName } from "../../core/wizard/wizardState";

function ScreenFields({
  screen,
  design,
  suggestions: offered,
  evaluation,
  onChange,
  name,
  dispatch,
}: DesignFieldsProps & {
  readonly screen: WizardScreen;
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
  readonly screen: WizardScreen;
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
  const evaluation = useMemo(() => evaluate(design), [design]);
  const offered = useMemo(() => suggestions(design, evaluation), [design, evaluation]);
  const name = wizardName(state);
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
  return (
    <div className="wizard">
      <ol className="wizard-steps" aria-label="Steps">
        {WIZARD_SCREENS.map((item) => (
          <li key={item} aria-current={item === screen ? "step" : undefined}>
            {SCREEN_TITLES[item]}
          </li>
        ))}
      </ol>
      <h3 ref={heading} className="wizard-title" tabIndex={-1}>
        {screenHeading(screen)}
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
        ready={canGoOn(screen, evaluation, name)}
        dispatch={dispatch}
        onCreate={() => {
          onFinish(design, name.trim());
        }}
      />
    </div>
  );
}
