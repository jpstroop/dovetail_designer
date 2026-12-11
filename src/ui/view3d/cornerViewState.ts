import type { BoardRole } from "../../core/design/design";
import type { CornerScene } from "./cornerScene";

/** What the 3D view remembers: its scene, and how the user has set the boards. */
export interface CornerViewState {
  /** The live scene, while the canvas is shown and the browser has WebGL. */
  readonly scene: CornerScene | undefined;
  /** Whether the browser turned out to have no WebGL. */
  readonly unsupported: boolean;
  /** Whether the tail board is moved out. */
  readonly apart: boolean;
  /** Which boards are hidden. */
  readonly hidden: Readonly<Record<BoardRole, boolean>>;
}

/**
 * A change to the 3D view: a scene made for the canvas or let go, no WebGL to make one, the
 * boards taken apart or put together, or a board hidden or shown again.
 */
export type CornerViewAction =
  | { readonly type: "attached"; readonly scene: CornerScene }
  | { readonly type: "detached" }
  | { readonly type: "unsupported" }
  | { readonly type: "apart" }
  | { readonly type: "hidden"; readonly board: BoardRole };

/** A 3D view before its canvas is shown: no scene, the boards together and both shown. */
export const CORNER_VIEW_START: CornerViewState = {
  scene: undefined,
  unsupported: false,
  apart: false,
  hidden: { pin: false, tail: false },
};

/**
 * The 3D view's state after an action. Taking apart and hiding a board each switch to the other
 * way; the boards stay as they are while scenes come and go.
 */
export function cornerViewReducer(
  state: CornerViewState,
  action: CornerViewAction,
): CornerViewState {
  switch (action.type) {
    case "attached":
      return { ...state, scene: action.scene };
    case "detached":
      return { ...state, scene: undefined };
    case "unsupported":
      return { ...state, unsupported: true };
    case "apart":
      return { ...state, apart: !state.apart };
    case "hidden":
      return {
        ...state,
        hidden: { ...state.hidden, [action.board]: !state.hidden[action.board] },
      };
  }
}
