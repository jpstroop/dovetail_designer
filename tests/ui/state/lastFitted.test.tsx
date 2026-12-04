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
    const { result, rerender } = renderHook((evaluation: Evaluation) => useLastFitted(evaluation), {
      initialProps: failed,
    });
    expect(result.current).toBeUndefined();
    rerender(good);
    expect(result.current).toBe(good);
    rerender(failed);
    expect(result.current).toBe(good);
  });
});
