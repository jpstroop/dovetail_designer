import { afterEach } from "vitest";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { ease } from "../../../src/ui/view3d/motion";
import { motion } from "../../../src/ui/view3d/motion";
import { UI } from "../../../src/ui/uiConfig";

afterEach(() => {
  vi.useRealTimers();
});

const FRAME_MS = 16;

describe("ease", () => {
  it("runs from 0 to 1, slow at both ends and halfway at the middle", () => {
    expect([0, 0.5, 1].map(ease)).toEqual([0, 0.5, 1]);
    expect(ease(0.1)).toBeLessThan(0.1);
    expect(ease(0.9)).toBeGreaterThan(0.9);
  });
});

describe("motion", () => {
  it("applies its progress and renders each frame until it is done", () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    const render = vi.fn();
    const seen: Array<number> = [];
    motion(render).run((t) => {
      seen.push(t);
    });
    vi.advanceTimersByTime(UI.view3d.animationMs * 2);
    expect(seen.at(-1)).toBe(1);
    expect(seen.slice(0, -1).every((t) => t > 0 && t < 1)).toBe(true);
    expect(render).toHaveBeenCalledTimes(seen.length);
  });

  it("stops when cancelled, and when run again, starts over", () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    const moving = motion(vi.fn());
    const first: Array<number> = [];
    moving.run((t) => {
      first.push(t);
    });
    vi.advanceTimersByTime(FRAME_MS * 2);
    moving.cancel();
    const stopped = first.length;
    expect(stopped).toBeGreaterThan(0);
    vi.advanceTimersByTime(UI.view3d.animationMs);
    expect(first).toHaveLength(stopped);
    const second: Array<number> = [];
    moving.run((t) => {
      second.push(t);
    });
    moving.run((t) => {
      second.push(-t);
    });
    vi.advanceTimersByTime(UI.view3d.animationMs * 2);
    expect(second.every((t) => t <= 0)).toBe(true);
    expect(second.at(-1)).toBe(-1);
  });
});
