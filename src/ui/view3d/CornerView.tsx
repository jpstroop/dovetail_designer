import type { JSX } from "react";
import { useCallback } from "react";
import { useContext } from "react";
import { useEffect } from "react";
import { useReducer } from "react";
import type { Corner } from "../../core/geometry/corner";
import type { BoardRole } from "../../core/design/design";
import type { CornerViewAction } from "./cornerViewState";
import type { CornerViewState } from "./cornerViewState";
import { CORNER_VIEW_START } from "./cornerViewState";
import { cornerViewReducer } from "./cornerViewState";
import { SceneFactoryContext } from "./sceneFactory";
import { FoldingSection } from "../FoldingSection";
import { ProblemText } from "../ProblemText";

const BOARDS: ReadonlyArray<BoardRole> = ["pin", "tail"];

function ViewActions({
  state,
  dispatch,
}: {
  readonly state: CornerViewState;
  readonly dispatch: (action: CornerViewAction) => void;
}): JSX.Element {
  const { scene, unsupported, apart, hidden } = state;
  return (
    <>
      {BOARDS.map((board) => (
        <button
          key={board}
          type="button"
          className="dtaw-button"
          aria-pressed={hidden[board]}
          disabled={unsupported}
          onClick={() => {
            dispatch({ type: "hidden", board });
          }}
        >
          {hidden[board] ? `Show ${board} board` : `Hide ${board} board`}
        </button>
      ))}
      <button
        type="button"
        className="dtaw-button"
        disabled={unsupported}
        onClick={() => {
          dispatch({ type: "apart" });
        }}
      >
        {apart ? "Put together" : "Take apart"}
      </button>
      <button
        type="button"
        className="dtaw-button"
        disabled={unsupported}
        onClick={() => {
          scene?.resetView();
        }}
      >
        Reset view
      </button>
    </>
  );
}

/**
 * The corner in 3D, in the woods' colors with its edges drawn. Drag to orbit, right-drag to pan
 * and scroll to zoom; Take apart moves the tail board out and Put together brings it back, and
 * either board can be hidden to see the other alone. Reset view brings the camera back to where it
 * starts, leaving the boards as they are. Its heading folds it away with its buttons, keeping the
 * scene to show again. A problem with the design shows across the top of the view, staying in
 * sight while any of the view is, and unfolds the view when it appears. The scene comes from the
 * {@link SceneFactoryContext}.
 */
export function CornerView({
  corner,
  problem,
}: {
  readonly corner: Corner;
  readonly problem?: string | undefined;
}): JSX.Element {
  const createScene = useContext(SceneFactoryContext);
  const [state, dispatch] = useReducer(cornerViewReducer, CORNER_VIEW_START);
  const { scene, unsupported, apart, hidden } = state;

  const attach = useCallback(
    (canvas: HTMLCanvasElement | null): (() => void) | undefined => {
      if (canvas === null) {
        return undefined;
      }
      const made = createScene(canvas);
      if (made === undefined) {
        dispatch({ type: "unsupported" });
        return undefined;
      }
      dispatch({ type: "attached", scene: made });
      return (): void => {
        made.dispose();
        dispatch({ type: "detached" });
      };
    },
    [createScene],
  );

  useEffect(() => {
    scene?.show(corner);
  }, [scene, corner]);

  useEffect(() => {
    scene?.setApart(apart);
  }, [scene, apart]);

  useEffect(() => {
    for (const board of BOARDS) {
      scene?.setHidden(board, hidden[board]);
    }
  }, [scene, hidden]);

  return (
    <FoldingSection
      title="3D view"
      className="view3d"
      failing={problem !== undefined}
      tools={<ViewActions state={state} dispatch={dispatch} />}
    >
      <div className="stage">
        {problem !== undefined && (
          <div className="stage-problem">
            <ProblemText text={problem} />
          </div>
        )}
        <canvas
          ref={attach}
          className="corner-canvas"
          hidden={unsupported}
          aria-label="The corner in 3D: drag to turn it, scroll to zoom"
        />
      </div>
      {unsupported ? (
        <p className="dtaw-note">The 3D view needs WebGL, which this browser doesn’t offer.</p>
      ) : (
        <p className="dtaw-note">
          Drag to turn the corner, right-drag to move it, and scroll to zoom.
        </p>
      )}
    </FoldingSection>
  );
}
