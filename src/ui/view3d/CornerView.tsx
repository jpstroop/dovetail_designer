import type { JSX } from "react";
import { useEffect } from "react";
import { useState } from "react";
import type { Corner } from "../../core/geometry/corner";
import type { CornerScene } from "./cornerScene";
import type { SceneFactory } from "./cornerScene";
import { createCornerScene } from "./cornerScene";

/**
 * The corner in 3D, in the woods' colors with its edges drawn. Drag to orbit and scroll to zoom;
 * Take apart moves the tail board out and Put together brings it back. A problem with the design
 * shows across the top of the view, staying in sight while any of the view is.
 */
export function CornerView({
  corner,
  problem,
  createScene = createCornerScene,
}: {
  readonly corner: Corner;
  readonly problem?: string | undefined;
  readonly createScene?: SceneFactory;
}): JSX.Element {
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const [scene, setScene] = useState<CornerScene | undefined>(undefined);
  const [unsupported, setUnsupported] = useState(false);
  const [apart, setApart] = useState(false);

  useEffect(() => {
    if (canvas === null) return;
    const made = createScene(canvas);
    if (made === undefined) {
      setUnsupported(true);
      return;
    }
    setScene(made);
    return () => {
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

  return (
    <section className="panel view3d" aria-label="3D view">
      <div className="bar">
        <h2 className="heading">3D view</h2>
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
