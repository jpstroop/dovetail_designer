import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { figureCaption } from "../../../src/ui/drawing/figureText";
import { figureLabel } from "../../../src/ui/drawing/figureText";
import { listed } from "../../../src/ui/drawing/figureText";
import { layoutFigure } from "../../../src/ui/drawing/layoutFigure";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";
import { secretJoint } from "../../support/makeDesign";
import { fittedOf } from "../../support/makeDesign";

const fitted = fittedOf(makeDesign());

describe("listed", () => {
  it("joins items in prose, with or without a serial comma", () => {
    expect(listed(["a"], true)).toBe("a");
    expect(listed(["a", "b"], false)).toBe("a and b");
    expect(listed(["a", "b", "c"], true)).toBe("a, b, and c");
  });
});

describe("figureLabel", () => {
  it("names the views shown, the main one first", () => {
    expect(figureLabel(layoutFigure(fitted.view, fitted.dimensions, "none"))).toBe(
      "Layout of the tail board’s outside face",
    );
    const lapped = fittedOf(makeDesign({ joint: { type: "half_blind", lap: inches(0.25) } }));
    expect(figureLabel(layoutFigure(lapped.view, lapped.dimensions, "none"))).toBe(
      "Layout of the tail board’s outside face and both ends",
    );
    const secret = fittedOf(makeDesign({ joint: secretJoint() }));
    expect(figureLabel(layoutFigure(secret.view, secret.dimensions, "none"))).toBe(
      "Layout of the tail board’s inside face, both ends and the rebated ends",
    );
  });
});

describe("figureCaption", () => {
  it("says what the fills are when only the main view shows", () => {
    expect(figureCaption(layoutFigure(fitted.view, fitted.dimensions, "none"))).toBe(
      "The tail board’s outside face. The tails are the wood that stays, and the dotted areas " +
        "are the pin board.",
    );
  });

  it("says where the other views are, then keys the fills", () => {
    const lapped = fittedOf(makeDesign({ joint: { type: "half_blind", lap: inches(0.25) } }));
    expect(figureCaption(layoutFigure(lapped.view, lapped.dimensions, "none"))).toBe(
      "The tail board’s outside face, and at the right, the top and bottom ends of the " +
        "corner. Dotted areas are the pin board, and dashed lines are hidden edges.",
    );
    const mitered = fittedOf(makeDesign({ joint: { type: "mitered_half_blind" } }));
    expect(figureCaption(layoutFigure(mitered.view, mitered.dimensions, "none"))).toMatch(
      /^The tail board’s outside face, the pin board’s end to its right, and at the far right,/,
    );
  });

  it("says why a hidden joint shows its inside face", () => {
    const secret = fittedOf(makeDesign({ joint: secretJoint() }));
    expect(figureCaption(layoutFigure(secret.view, secret.dimensions, "none"))).toMatch(
      /^The joint is hidden on both faces, so this is the tail board’s inside face, marked after/,
    );
  });
});
