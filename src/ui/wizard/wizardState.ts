import type { Design } from "../../core/design/design";
import { newDesign } from "../../core/design/design";

/** One of the wizard's screens. */
export type Screen = "joint" | "size" | "layout" | "name";

/** The wizard's screens in order. */
export const SCREENS: ReadonlyArray<Screen> = ["joint", "size", "layout", "name"];

/** Each screen's name, as the steps show it. */
export const SCREEN_TITLES: Readonly<Record<Screen, string>> = {
  joint: "Joint",
  size: "Size and boards",
  layout: "Layout",
  name: "Name",
};

/** The screen after each, the last staying where it is. */
export const NEXT_SCREEN: Readonly<Record<Screen, Screen>> = {
  joint: "size",
  size: "layout",
  layout: "name",
  name: "name",
};

/** The screen before each, the first staying where it is. */
export const PREVIOUS_SCREEN: Readonly<Record<Screen, Screen>> = {
  joint: "joint",
  size: "joint",
  layout: "size",
  name: "layout",
};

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
