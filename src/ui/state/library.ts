import type { SaveStatus } from "./autoSave";

/** What the app knows about its saved designs and the open one. */
export interface Library {
  /** Whether the design to start from has been found. */
  readonly ready: boolean;
  /**
   * How many times the start dialog has been called for: on opening with no design to open, and
   * each time the last saved design is deleted.
   */
  readonly starts: number;
  /** How many designs have been opened, counting each switch from one design to another. */
  readonly shown: number;
  /** The open design's id, or undefined until it is first saved. */
  readonly openId: string | undefined;
  /** The open design's name, or undefined until it is first saved. */
  readonly name: string | undefined;
  /** Whether the open design's latest change is kept. */
  readonly saving: SaveStatus;
  /** Why designs can't be saved, while they can't. */
  readonly problem: string | undefined;
}

/** A change to what the app knows about its saved designs. */
export type LibraryAction =
  | { readonly type: "ready" }
  | { readonly type: "opened"; readonly id: string; readonly name: string }
  | { readonly type: "shown"; readonly id: string | undefined; readonly name: string }
  | { readonly type: "renamed"; readonly id: string; readonly name: string }
  | { readonly type: "saving"; readonly saving: SaveStatus }
  | { readonly type: "start" }
  | { readonly type: "problem"; readonly problem: string | undefined };

/** Before the design to start from has been found. */
export const LOADING: Library = {
  ready: false,
  starts: 0,
  shown: 0,
  openId: undefined,
  name: undefined,
  saving: "saved",
  problem: undefined,
};

/**
 * Applies a change: a design saved for the first time, one opened (undefined for one not saved),
 * a rename, how saving goes, a call for the start dialog, or a problem with storage.
 */
export function libraryReducer(state: Library, action: LibraryAction): Library {
  switch (action.type) {
    case "ready":
      return { ...state, ready: true };
    case "opened":
      return { ...state, openId: action.id, name: action.name };
    case "shown":
      return {
        ...state,
        openId: action.id,
        name: action.id === undefined ? undefined : action.name,
        saving: "saved",
        shown: state.shown + 1,
      };
    case "renamed":
      return action.id === state.openId ? { ...state, name: action.name } : state;
    case "saving":
      return { ...state, saving: action.saving };
    case "start":
      return { ...state, openId: undefined, name: undefined, starts: state.starts + 1 };
    case "problem":
      return { ...state, problem: action.problem };
  }
}
