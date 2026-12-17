import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { SPECIES } from "../../../src/core/boards/species";
import type { Design } from "../../../src/core/design/design";
import { settle } from "../../../src/core/design/design";
import { textWidth } from "../../../src/core/drawing/dimensionChain";
import { usualFontSize } from "../../../src/core/drawing/dimensionPlan";
import type { LayoutView } from "../../../src/core/drawing/layoutView";
import { layoutView } from "../../../src/core/drawing/layoutView";
import { usualReach } from "../../../src/core/drawing/layoutView";
import { jointSections } from "../../../src/core/joint/jointSections";
import { fittedOf } from "../../support/makeDesign";
import { CONFIG } from "../../../src/core/config";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";
import { secretJoint } from "../../support/makeDesign";

function view(design: Design): LayoutView {
  const settled = settle(design);
  const { frame, layout, dimensions } = fittedOf(design);
  const fontSize = usualFontSize(settled.width);
  const sections = jointSections(settled, frame, layout);
  const reach = { ...usualReach(settled, fontSize), marked: dimensions.marked };
  return layoutView(settled, frame, sections, reach, fontSize);
}

describe("layoutView", () => {
  it("outlines the tail board around its tails, and dots each socket as the pin board", () => {
    const design = makeDesign();
    const { frame, layout } = fittedOf(design);
    const sections = jointSections(settle(design), frame, layout);
    const result = view(design);
    const left = -0.75 * CONFIG.inch - 0.35 * 6 * CONFIG.inch;
    const [first] = sections.tails;
    expect(result.tails).toHaveLength(1);
    expect(result.pins).toEqual([]);
    expect(result.dotted).toHaveLength(5);
    expect(result.dotted[0]?.[0]).toEqual([-0.75 * CONFIG.inch, 0]);
    expect(result.lapNotes).toEqual([]);
    expect(result.tails[0]).toHaveLength(4 + 4 * 4);
    expect(result.tails[0]?.slice(0, 2)).toEqual([
      [left, 0],
      [-0.75 * CONFIG.inch, 0],
    ]);
    expect(result.tails[0]?.slice(2, 6)).toEqual(
      [first?.[0], first?.[3], first?.[2], first?.[1]].map((point) => [
        -(point?.[0] ?? 0),
        point?.[1],
      ]),
    );
    expect(result.tails[0]?.slice(-2)).toEqual([
      [-0.75 * CONFIG.inch, 6 * CONFIG.inch],
      [left, 6 * CONFIG.inch],
    ]);
    expect(result.tailColor).toBe(SPECIES.ash.color);
    expect(result.pinColor).toBe(SPECIES.walnut.color);
  });

  it("draws a secret mitered joint's inside face with its miters on the tail board", () => {
    const design = makeDesign({ joint: secretJoint() });
    const { layout } = fittedOf(design);
    const result = view(design);
    expect(result.hidden).toBe(true);
    expect(result.tails).toHaveLength(1 + 2 + 3);
    expect(result.tails[1]?.[0]).toEqual([-0.75 * CONFIG.inch, 0]);
    expect(result.tails[1]?.[1]?.[1]).toBeCloseTo(0.35 * CONFIG.inch, 9);
    expect(result.tails[1]?.[3]).toEqual([-0.1875 * CONFIG.inch, 0]);
    expect(result.pins).toHaveLength(3);
    expect(result.dotted).toHaveLength(1);
    expect(result.dotted[0]).toHaveLength(4 + 4 * layout.pins.length);
    expect(result.lapNotes.map(({ text }) => text)).toEqual(["Lap"]);
    expect(result.hatched).toHaveLength(2);
    expect(result.keys).toEqual(["Dotted areas are the pin board", "Hatched faces are mitered"]);
    expect(view(makeDesign()).hidden).toBe(false);
  });

  it("dots the lap and the sockets as one pin board interlocking with the tails", () => {
    const design = makeDesign({ joint: { type: "half_blind", lap: inches(0.25) } });
    const { layout } = fittedOf(design);
    const result = view(design);
    const lap = -0.25 * CONFIG.inch;
    expect(result.pins).toHaveLength(2);
    expect(result.hiddenLines).toHaveLength(2);
    expect(result.keys).toEqual([
      "Dotted areas are the pin board",
      "Dashed lines are hidden edges",
    ]);
    expect(result.dotted).toHaveLength(1);
    const area = result.dotted[0] ?? [];
    expect(area).toHaveLength(4 + 4 * layout.pins.length);
    expect(area.slice(0, 3)).toEqual([
      [-0, 0],
      [-0, 6 * CONFIG.inch],
      [lap, 6 * CONFIG.inch],
    ]);
    expect(area.at(-1)).toEqual([lap, 0]);
    expect(area.slice(3, 7).map(([u]) => u)).toEqual([
      lap,
      -0.75 * CONFIG.inch,
      -0.75 * CONFIG.inch,
      lap,
    ]);
    expect(area[4]?.[1]).toBe(6 * CONFIG.inch);
    const [note] = result.lapNotes;
    expect(note?.text).toBe("Lap");
    expect(note?.position[0]).toBeCloseTo(lap / 2, 9);
    expect(note?.position[1]).not.toBeCloseTo(3 * CONFIG.inch, 3);
  });

  it("leaves out the lap's name where the lap is thinner than the text is high", () => {
    const fontSize = usualFontSize(inches(8));
    for (const [lap, shown] of [
      [0.125, 0],
      [fontSize / CONFIG.inch, 1],
    ] as const) {
      const result = view(
        makeDesign({ width: 8, joint: { type: "half_blind", lap: inches(lap) } }),
      );
      expect(result.lapNotes).toHaveLength(shown);
    }
    const secret = view(makeDesign({ width: 12, joint: secretJoint(0.1875) }));
    expect(secret.lapNotes).toEqual([]);
  });

  it("adds the miters to the tail board", () => {
    const result = view(makeDesign({ joint: { type: "mitered", bottom: inches(0.5) } }));
    expect(result.tails[1]).toEqual([
      [-0.75 * CONFIG.inch, 0],
      [0, 0],
      [0, 0.5 * CONFIG.inch],
      [-0.75 * CONFIG.inch, 0.5 * CONFIG.inch],
    ]);
  });

  it("draws a mitered half-blind joint's face beside its other views, with any miters", () => {
    const design = makeDesign({
      joint: { type: "mitered_half_blind", top: inches(0.5), topStyle: "half_tail" },
    });
    const { layout } = fittedOf(design);
    const drawn = view(design);
    expect(drawn.views).toEqual(["face", "pin_end", "top_end", "bottom_end"]);
    expect(drawn.tails).toHaveLength(1 + 1 + 2);
    expect(drawn.tails[0]).toHaveLength(4 + 4 * layout.tails.length);
    expect(drawn.tails[1]).toEqual([
      [-0.75 * CONFIG.inch, 5.5 * CONFIG.inch],
      [0, 5.5 * CONFIG.inch],
      [0, 6 * CONFIG.inch],
      [-0.75 * CONFIG.inch, 6 * CONFIG.inch],
    ]);
    expect(drawn.tails[0]?.slice(2, 6).map(([u]) => u)).toEqual([
      -0.75 * CONFIG.inch,
      -0,
      -0,
      -0.75 * CONFIG.inch,
    ]);
    expect(drawn.pins).toHaveLength(layout.pins.length + layout.tails.length + 1 + 2);
    expect(drawn.hatched.length).toBeGreaterThan(0);
    expect(drawn.titles.map(({ text }) => text)).toEqual([
      "Tail board, outside face",
      "Pin board, end",
      "Top end",
      "Bottom end",
    ]);
  });

  it("reaches as far as asked, by default a share of the width left and nothing right", () => {
    const design = makeDesign({ joint: { type: "mitered_half_blind" } });
    const settled = settle(design);
    const { frame, layout, dimensions } = fittedOf(design);
    const sections = jointSections(settled, frame, layout);
    const fontSize = usualFontSize(settled.width);
    const reach = usualReach(settled, fontSize);
    const { marked } = dimensions;
    expect(reach).toEqual({
      left: -0.75 * CONFIG.inch - 0.35 * 6 * CONFIG.inch,
      right: 0,
    });
    const usual = view(design);
    expect(usual.tails[0]?.[0]).toEqual([reach.left, 0]);
    expect(usual.titles[0]?.position[0]).toBe(reach.left);
    const wide = layoutView(settled, frame, sections, { left: -500, right: 30, marked }, fontSize);
    expect(wide.tails[0]?.[0]).toEqual([-500, 0]);
    expect(wide.tails[0]?.at(-1)).toEqual([-500, 6 * CONFIG.inch]);
    expect(wide.tails[0]?.slice(1, -1)).toEqual(usual.tails[0]?.slice(1, -1));
    expect(wide.titles[0]?.text).toBe("Tail board, outside face");
    expect(wide.titles[0]?.position).toEqual([-500, usual.titles[0]?.position[1]]);
    expect(wide.titles[1]?.position[0]).toBeCloseTo((usual.titles[1]?.position[0] ?? 0) + 30, 9);
    expect(wide.pins[0]?.[0]?.[0]).toBeCloseTo((usual.pins[0]?.[0]?.[0] ?? 0) + 30, 9);
  });

  it("shows more of the tail board under larger text, so its title ends short of the joint", () => {
    const settled = settle(makeDesign({ joint: secretJoint() }));
    const usual = usualFontSize(settled.width);
    const baseline = -0.75 * CONFIG.inch;
    for (const times of [1, 2, 8]) {
      const { left } = usualReach(settled, times * usual);
      expect(left).toBeCloseTo(baseline - times * 0.35 * 6 * CONFIG.inch, 9);
      expect(left + textWidth("Tail board, outside face", times * usual)).toBeLessThan(baseline);
    }
    expect(usualReach(settled, usual / 2)).toEqual(usualReach(settled, usual));
  });

  it("draws a through joint in one view, with nothing hatched, dashed or titled", () => {
    const drawn = view(makeDesign());
    expect(drawn.views).toEqual(["face"]);
    expect(drawn.hatched).toEqual([]);
    expect(drawn.hiddenLines).toEqual([]);
    expect(drawn.titles).toEqual([]);
    expect(drawn.keys).toEqual(["Dotted areas are the pin board"]);
  });
});
