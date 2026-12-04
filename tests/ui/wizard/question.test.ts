import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { newDesign } from "../../../src/core/design/design";
import { choiceQuestion } from "../../../src/ui/wizard/question";
import { lengthQuestion } from "../../../src/ui/wizard/question";
import { shown } from "../../../src/ui/wizard/question";
import { inches } from "../../makeDesign";

const design = newDesign(inches(6), "in");

describe("shown", () => {
  it("rounds to the form people type", () => {
    expect(shown(5, "in")).toBe("13/64");
    expect(shown(inches(1.5), "in")).toBe("1-1/2");
    expect(shown(inches(6), "in")).toBe("6");
    expect(shown(0, "in")).toBe("0");
    expect(shown(5.04, "mm")).toBe("5");
    expect(shown(12.66, "mm")).toBe("12.7");
  });
});

describe("lengthQuestion", () => {
  const optional = lengthQuestion({
    id: "proud",
    prompt: "Proud",
    offer: () => 5,
    get: (d) => d.proud,
    set: (d, proud) => ({ ...d, proud }),
    optional: true,
  });

  it("offers the set value, else the suggestion, and unsets an accepted suggestion", () => {
    expect(optional.initial(design)).toBe("13/64");
    expect(optional.initial({ ...design, proud: inches(1 / 8) })).toBe("1/8");
    expect(optional.apply(design, " 13/64 ").proud).toBeUndefined();
    expect(optional.apply(design, "1/4").proud).toBeCloseTo(inches(1 / 4));
  });

  it("keeps a required field's exact offer when accepted", () => {
    const required = lengthQuestion({
      id: "width",
      prompt: "Width",
      offer: () => 5,
      get: () => undefined,
      set: (d, width) => ({ ...d, width }),
      optional: false,
    });
    expect(required.apply(design, "13/64").width).toBe(5);
    expect(required.apply(design, "2").width).toBeCloseTo(inches(2));
  });
});

describe("choiceQuestion", () => {
  it("refuses an answer it doesn't offer", () => {
    const question = choiceQuestion({
      id: "units",
      prompt: "Units",
      options: [{ value: "in", label: "Inches", detail: "" }],
      get: (d) => d.units,
      set: (d, units) => ({ ...d, units }),
    });
    expect(question.apply(design, "in")).toEqual(design);
    expect(() => question.apply(design, "ft")).toThrow(/choose one of in/);
  });
});
