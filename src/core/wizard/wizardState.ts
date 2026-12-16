import type { Design } from "../design/design";
import { newDesign } from "../design/design";
import { designName } from "../design/designName";

/** One of the New design wizard's screens. */
export type WizardScreen = (typeof WIZARD_SCREENS)[number];

/** The wizard's screens in order: the joint, the size and boards, the layout and the name. */
export const WIZARD_SCREENS = ["joint", "size", "layout", "name"] as const;

/** Each screen's name, as the steps show it. */
export const SCREEN_TITLES: Readonly<Record<WizardScreen, string>> = {
  joint: "Joint",
  size: "Size and boards",
  layout: "Layout",
  name: "Name",
};

/** The screen after `screen`, the last staying where it is. */
export function nextScreen(screen: WizardScreen): WizardScreen {
  return WIZARD_SCREENS[WIZARD_SCREENS.indexOf(screen) + 1] ?? screen;
}

/** The screen before `screen`, the first staying where it is. */
export function previousScreen(screen: WizardScreen): WizardScreen {
  return WIZARD_SCREENS[WIZARD_SCREENS.indexOf(screen) - 1] ?? screen;
}

/** Where the wizard is: the screen shown, the design so far and any name typed. */
export interface WizardState {
  readonly screen: WizardScreen;
  readonly design: Design;
  /** The name typed, or undefined to offer one taken from the joint. */
  readonly name: string | undefined;
}

/** A change to the wizard: a new design, a name typed, or another screen. */
export type WizardAction =
  | { readonly type: "design"; readonly design: Design }
  | { readonly type: "name"; readonly name: string }
  | { readonly type: "go"; readonly screen: WizardScreen };

/**
 * A wizard at its first screen, starting from a new design of the given width and units, every
 * other field at its suggestion.
 */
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

/** The wizard's name for the design: the name typed, or one offered from the joint. */
export function wizardName({ name, design }: WizardState): string {
  return name ?? designName(design);
}
