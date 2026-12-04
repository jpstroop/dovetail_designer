import { attempt } from "../../core/attempt";
import type { Design } from "../../core/design/design";
import { newDesign } from "../../core/design/design";
import { DocumentError } from "../../core/document/readDocument";
import { parseDocument } from "../../core/document/readDocument";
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
  | { readonly type: "open"; readonly text: string; readonly name: string }
  | { readonly type: "message"; readonly message: StatusMessage | undefined }
  | { readonly type: "marking"; readonly marking: Marking };

/** The design a first visit starts with: a 6″ through joint with every default. */
export const START: Design = newDesign(6 * CONFIG.inch, "in");

/** The starting state: the design saved in this browser, or the starting design. */
export function initialState(saved: Design | undefined): DesignerState {
  return { design: saved ?? START, message: undefined, marking: "dimensions" };
}

function open(state: DesignerState, text: string, name: string): DesignerState {
  const design = attempt(() => parseDocument(text), DocumentError);
  if (design instanceof DocumentError) {
    return {
      ...state,
      message: { text: `Could not open ${name}: ${design.message}`, error: true },
    };
  }
  return { ...state, design, message: { text: `Opened ${name}.`, error: false } };
}

/** Applies an action to the designer's state. */
export function designerReducer(state: DesignerState, action: DesignerAction): DesignerState {
  switch (action.type) {
    case "design":
      return { ...state, design: action.design };
    case "open":
      return open(state, action.text, action.name);
    case "message":
      return { ...state, message: action.message };
    case "marking":
      return { ...state, marking: action.marking };
  }
}
