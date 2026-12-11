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
  /** How many designs have been opened, so the views never show one design's joint for another. */
  readonly shown: number;
  readonly message: StatusMessage | undefined;
  /** What the layout drawing marks on the boards. */
  readonly marking: Marking;
}

/** A change to the designer's state: the design changed, or another design opened. */
export type DesignerAction =
  | { readonly type: "design"; readonly design: Design }
  | { readonly type: "open"; readonly design: Design }
  | { readonly type: "message"; readonly message: StatusMessage | undefined }
  | { readonly type: "marking"; readonly marking: Marking };

/** The design a first visit starts with: a 6″ through joint with every default. */
export const START: Design = newDesign(CONFIG.startWidth, CONFIG.units);

/** The starting state: the starting design, until a saved one opens. */
export const INITIAL_STATE: DesignerState = {
  design: START,
  shown: 0,
  message: undefined,
  marking: "dimensions",
};

/** The designer's state after an action: a changed or opened design, a message or a marking. */
export function designerReducer(state: DesignerState, action: DesignerAction): DesignerState {
  switch (action.type) {
    case "design":
      return { ...state, design: action.design };
    case "open":
      return { ...state, design: action.design, shown: state.shown + 1 };
    case "message":
      return { ...state, message: action.message };
    case "marking":
      return { ...state, marking: action.marking };
  }
}
