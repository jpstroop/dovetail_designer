import type { Dispatch } from "react";
import type { JSX } from "react";
import type { DesignerAction } from "../state/designer";
import type { DesignerState } from "../state/designer";
import { DesignBoundary } from "./DesignBoundary";
import { Workspace } from "./Workspace";

/**
 * The open design's views and controls, changing the designer's state through `dispatch`; if they
 * fail to render, a note saying so with a way to start a new design.
 */
export function DesignViews({
  state,
  dispatch,
  onNew,
}: {
  readonly state: DesignerState;
  readonly dispatch: Dispatch<DesignerAction>;
  readonly onNew: () => void;
}): JSX.Element {
  const { design, shown, marking } = state;
  return (
    <DesignBoundary design={design} onNew={onNew}>
      <Workspace
        design={design}
        shown={shown}
        marking={marking}
        onChange={(next) => {
          dispatch({ type: "design", design: next });
        }}
        onMarking={(next) => {
          dispatch({ type: "marking", marking: next });
        }}
      />
    </DesignBoundary>
  );
}
