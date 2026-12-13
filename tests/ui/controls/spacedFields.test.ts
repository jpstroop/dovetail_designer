import { afterEach } from "vitest";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { suggestions } from "../../../src/core/design/suggestions";
import { evaluate } from "../../../src/core/evaluate";
import type { SpacedLayout } from "../../../src/core/layout/layout";
import { lengthScale } from "../../../src/ui/controls/scales";
import { SLIDERS } from "../../../src/ui/controls/sliders";
import type { SpacedField } from "../../../src/ui/controls/spacedFields";
import { spacedFields } from "../../../src/ui/controls/spacedFields";
import { makeDesign } from "../../support/makeDesign";

afterEach(() => {
  vi.restoreAllMocks();
});

const design = makeDesign();
const suggested = suggestions(design, evaluate(design));
const length = lengthScale("in", SLIDERS.pinWidth);

function fieldsOf(layout: SpacedLayout): ReadonlyArray<SpacedField> {
  return spacedFields(layout, length, suggested);
}

describe("spacedFields", () => {
  it("gives each spaced layout its fields, the tails first", () => {
    const keys = (layout: SpacedLayout): ReadonlyArray<string> =>
      fieldsOf(layout).map((field) => field.key);
    expect(keys({ type: "even" })).toEqual(["tails", "pin_width"]);
    expect(keys({ type: "graduated" })).toEqual(["tails", "pin_width", "ratio"]);
    expect(keys({ type: "random" })).toEqual(["tails", "seed", "pin_width", "variation"]);
    expect(keys({ type: "random", samePins: false })).toEqual([
      "tails",
      "seed",
      "pin_width_min",
      "pin_width_max",
      "variation",
    ]);
  });

  it("shows each field's value and suggestion, lengths on the length scale", () => {
    const [tails, pinWidth] = fieldsOf({ type: "even", tails: 4 });
    expect(tails?.value).toBe(4);
    expect(tails?.suggestion).toBe(suggested.tails);
    expect(tails?.scale).not.toBe(length);
    expect(pinWidth?.value).toBeUndefined();
    expect(pinWidth?.suggestion).toBe(suggested.pinWidth);
    expect(pinWidth?.scale).toBe(length);
  });

  it("sets a field, or leaves it out, keeping the rest of the layout", () => {
    const layout: SpacedLayout = { type: "graduated", tails: 3, ratio: 1.5 };
    const [tails, , ratio] = fieldsOf(layout);
    expect(tails?.next(5)).toEqual({ type: "graduated", tails: 5, ratio: 1.5 });
    expect(ratio?.next(undefined)).toEqual({ type: "graduated", tails: 3, ratio: undefined });
  });

  it("offers a new seed beside a random layout's seed, and nothing beside the rest", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const fields = fieldsOf({ type: "random", seed: 5 });
    const seed = fields.find((field) => field.key === "seed");
    expect(seed?.action?.text).toBe("New seed");
    expect(seed?.action?.next()).toEqual({ type: "random", seed: 6 });
    expect(fieldsOf({ type: "random" })[1]?.action?.next()).toEqual({
      type: "random",
      seed: (suggested.seed + 1) % (SLIDERS.seed.max + 1),
    });
    expect(fields.filter((field) => field.action !== undefined)).toHaveLength(1);
  });
});
