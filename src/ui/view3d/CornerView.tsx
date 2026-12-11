import type { JSX } from "react";
import { useEffect } from "react";
import { useState } from "react";
import type { Corner } from "../../core/geometry/corner";
import type { BoardRole } from "../../core/design/design";
import type { CornerScene } from "./cornerScene";
import type { SceneFactory } from "./cornerScene";
import { createCornerScene } from "./cornerScene";

const BOARDS: ReadonlyArray<BoardRole> = ["pin", "tail"];

const SHOWN: Readonly<Record<BoardRole, boolean>> = { pin: false, tail: false };

/**
 * The corner in 3D, in the woods' colors with its edges drawn. Drag to orbit, right-drag to pan
 * and scroll to zoom; Take apart moves the tail board out and Put together brings it back, and
 * either board can be hidden to see the other alone. Reset view brings the camera back to where it
 * starts, leaving the boards as they are. A problem with the design shows across the top of the
 * view, staying in sight while any of the view is.
 */
export function CornerView({
  corner,
  problem,
  createScene = createCornerScene,
}: {
  readonly corner: Corner;
  readonly problem?: string | undefined;
  readonly createScene?: SceneFactory | undefined;
}): JSX.Element {
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const [scene, setScene] = useState<CornerScene | undefined>(undefined);
  const [unsupported, setUnsupported] = useState(false);
  const [apart, setApart] = useState(false);
  const [hidden, setHidden] = useState(SHOWN);

  useEffect(() => {
    if (canvas === null) {
      return;
    }
    const made = createScene(canvas);
    if (made === undefined) {
      setUnsupported(true);
      return;
    }
    setScene(made);
    return (): void => {
      made.dispose();
      setScene(undefined);
    };
  }, [canvas, createScene]);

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
    <section className="panel view3d" aria-label="3D view">
      <div className="bar">
        <h2 className="heading">3D view</h2>
        <div className="actions">
          {BOARDS.map((board) => (
            <button
              key={board}
              type="button"
              className="button"
              aria-pressed={hidden[board]}
              disabled={unsupported}
              onClick={() => {
                setHidden({ ...hidden, [board]: !hidden[board] });
              }}
            >
              {hidden[board] ? `Show ${board} board` : `Hide ${board} board`}
            </button>
          ))}
          <button
            type="button"
            className="button"
            disabled={unsupported}
            onClick={() => {
              setApart(!apart);
            }}
          >
            {apart ? "Put together" : "Take apart"}
          </button>
          <button
            type="button"
            className="button"
            disabled={unsupported}
            onClick={() => {
              scene?.resetView();
            }}
          >
            Reset view
          </button>
        </div>
      </div>
      <div className="stage">
        {problem !== undefined && (
          <div className="stage-problem">
            <p className="problem" role="alert">
              {problem}
            </p>
          </div>
        )}
        <canvas
          ref={setCanvas}
          className="corner-canvas"
          hidden={unsupported}
          aria-label="The corner in 3D: drag to turn it, scroll to zoom"
        />
      </div>
      {unsupported ? (
        <p className="note">The 3D view needs WebGL, which this browser doesn’t offer.</p>
      ) : (
        <p className="note">Drag to turn the corner, right-drag to move it, and scroll to zoom.</p>
      )}
    </section>
  );
}
