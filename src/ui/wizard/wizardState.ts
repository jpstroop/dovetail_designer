import type { Design } from "../../core/design/design";
import { newDesign } from "../../core/design/design";

/** One of the wizard's screens. */
export type Screen = (typeof SCREENS)[number];

/** The wizard's screens in order. */
export const SCREENS = ["joint", "size", "layout", "name"] as const;

/** Each screen's name, as the steps show it. */
export const SCREEN_TITLES: Readonly<Record<Screen, string>> = {
  joint: "Joint",
  size: "Size and boards",
  layout: "Layout",
  name: "Name",
};

/** The screen after `screen`, the last staying where it is. */
export function nextScreen(screen: Screen): Screen {
  return SCREENS[SCREENS.indexOf(screen) + 1] ?? screen;
}

/** The screen before `screen`, the first staying where it is. */
export function previousScreen(screen: Screen): Screen {
  return SCREENS[SCREENS.indexOf(screen) - 1] ?? screen;
}

/** Where the wizard is: the screen shown, the design so far and any name typed. */
export interface WizardState {
  readonly screen: Screen;
  readonly design: Design;
  /** The name typed, or undefined to offer one taken from the joint. */
  readonly name: string | undefined;
}

/** A change to the wizard: a new design, a name typed, or another screen. */
export type WizardAction =
  | { readonly type: "design"; readonly design: Design }
  | { readonly type: "name"; readonly name: string }
  | { readonly type: "go"; readonly screen: Screen };

/** A wizard at its first screen, starting from a design of the given width and units. */
export function startWizard({ width, units }: Design): WizardState {
  return { screen: "joint", design: newDesign(width, units), name: undefined };
}

/** Applies a change to the wizard. */
export function wizardReducer(state: WizardState, action: WizardAction): WizardState {
  switch (action.type) {
    case "design":
      return { ...state, design: action.design };
    case "name":
      return { ...state, name: action.name };
    case "go":
      return { ...state, screen: action.screen };
  }
}

/** A change to the New design dialog: the wizard started from a design, closed, or changed. */
export type NewDesignAction =
  WizardAction | { readonly type: "start"; readonly design: Design } | { readonly type: "close" };

/**
 * The New design dialog's wizard after an action: started afresh from a design, gone once closed,
 * or changed while open. A change with no wizard open leaves none.
 */
export function newDesignReducer(
  state: WizardState | undefined,
  action: NewDesignAction,
): WizardState | undefined {
  switch (action.type) {
    case "start":
      return startWizard(action.design);
    case "close":
      return undefined;
    case "design":
    case "name":
    case "go":
      return state === undefined ? undefined : wizardReducer(state, action);
  }
}
