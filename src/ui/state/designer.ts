import type { Design } from "../../core/design/design";
import { newDesign } from "../../core/design/design";
import { CONFIG } from "../../core/config";
import type { Marking } from "../drawing/layoutFigure";

/** A status line shown under the page, green or red. */
export interface StatusMessage {
  readonly text: string;
  readonly error: boolean;
}

/** Everything the designer remembers; the rest is derived through the core. */
export interface DesignerState {
  readonly design: Design;
  readonly message: StatusMessage | undefined;
  /** What the layout drawing marks on the boards. */
  readonly marking: Marking;
}

/** A change to the designer's state. */
export type DesignerAction =
  | { readonly type: "design"; readonly design: Design }
  | { readonly type: "message"; readonly message: StatusMessage | undefined }
  | { readonly type: "marking"; readonly marking: Marking };

/** The design a first visit starts with: a 6″ through joint with every default. */
export const START: Design = newDesign(6 * CONFIG.inch, "in");

/** The starting state: the starting design, until a saved one opens. */
export const INITIAL_STATE: DesignerState = {
  design: START,
  message: undefined,
  marking: "dimensions",
};

/** Applies an action to the designer's state. */
export function designerReducer(state: DesignerState, action: DesignerAction): DesignerState {
  switch (action.type) {
    case "design":
      return { ...state, design: action.design };
    case "message":
      return { ...state, message: action.message };
    case "marking":
      return { ...state, marking: action.marking };
  }
}
