import { renderHook } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { newDesign } from "../../../src/core/design/design";
import type { Evaluation } from "../../../src/core/evaluate";
import { evaluate } from "../../../src/core/evaluate";
import { useLastFitted } from "../../../src/ui/state/lastFitted";

describe("useLastFitted", () => {
  it("keeps the last evaluation that fitted", () => {
    const failed = evaluate(newDesign(0, "in"));
    const good = evaluate(newDesign(152.4, "in"));
    const { result, rerender } = renderHook(
      ({ evaluation, design }: { evaluation: Evaluation; design: number }) =>
        useLastFitted(evaluation, design),
      { initialProps: { evaluation: failed, design: 0 } },
    );
    expect(result.current).toBeUndefined();
    rerender({ evaluation: good, design: 0 });
    expect(result.current).toBe(good);
    rerender({ evaluation: failed, design: 0 });
    expect(result.current).toBe(good);
  });

  it("forgets it when another design opens", () => {
    const failed = evaluate(newDesign(0, "in"));
    const good = evaluate(newDesign(152.4, "in"));
    const { result, rerender } = renderHook(
      ({ evaluation, design }: { evaluation: Evaluation; design: number }) =>
        useLastFitted(evaluation, design),
      { initialProps: { evaluation: good, design: 0 } },
    );
    rerender({ evaluation: good, design: 1 });
    expect(result.current).toBe(good);
    rerender({ evaluation: failed, design: 1 });
    expect(result.current).toBe(good);
    rerender({ evaluation: failed, design: 2 });
    expect(result.current).toBeUndefined();
  });
});
