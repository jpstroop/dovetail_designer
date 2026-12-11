import { UI } from "../uiConfig";

/** Eases a motion's progress from 0 to 1 in and out, slow at both ends. */
export function ease(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}

/** A motion over `UI.view3d.animationMs`, one frame at a time, which a new run replaces. */
export interface Motion {
  /** Starts the motion, cancelling any running, applying its progress from 0 to 1 each frame. */
  readonly run: (apply: (t: number) => void) => void;
  readonly cancel: () => void;
}

/** A motion that renders after applying each frame's progress. */
export function motion(render: () => void): Motion {
  let frame = 0;
  const cancel = (): void => {
    cancelAnimationFrame(frame);
  };
  return {
    run: (apply): void => {
      cancel();
      const start = performance.now();
      const step = (now: number): void => {
        const t = Math.min((now - start) / UI.view3d.animationMs, 1);
        apply(t);
        render();
        if (t < 1) {
          frame = requestAnimationFrame(step);
        }
      };
      frame = requestAnimationFrame(step);
    },
    cancel,
  };
}
