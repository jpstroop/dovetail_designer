import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Design } from "../../src/core/design/design";
import { settle } from "../../src/core/design/design";
import type { Summary } from "../../src/core/summary";
import { summarize } from "../../src/core/summary";
import { formatLength } from "../../src/core/units/length";
import { fitted } from "../makeDesign";
import { inches } from "../makeDesign";
import { makeDesign } from "../makeDesign";

function summary(design: Design): Summary {
  return summarize(settle(design), fitted(design));
}

describe("summarize", () => {
  it("describes a through joint and lists its pins and tails", () => {
    const { lines, rows } = summary(makeDesign());
    expect(lines).toEqual([
      "Through dovetail, 1:7 slope (8.1°), 6″ wide",
      "Tail board: 1⁄2″ thick, maple",
      "Pin board: 3⁄4″ thick, walnut",
    ]);
    expect(rows).toHaveLength(9);
    const shown = rows.map(({ kind, number, from, baseline, end }) => [
      kind,
      number,
      formatLength(from, "in"),
      formatLength(baseline, "in"),
      formatLength(end, "in"),
    ]);
    expect(shown[0]).toEqual(["pin", 1, "0″", "1⁄4″", "~9⁄64″"]);
    expect(shown[1]).toEqual(["tail", 1, "1⁄4″", "1″", "~1 7⁄32″"]);
    expect(shown.at(-1)?.slice(0, 2)).toEqual(["pin", 5]);
  });

  it("names a half-blind joint's lap and the species", () => {
    const { lines } = summary(
      makeDesign({ joint: { type: "half_blind", lap: inches(0.25) }, species: "oak" }),
    );
    expect(lines[0]).toMatch(/^Half-blind dovetail with a 1⁄4″ lap/);
    expect(lines[1]).toMatch(/oak$/);
  });

  it("names mahogany as mahogany/sapele", () => {
    expect(summary(makeDesign({ species: "mahogany" })).lines[2]).toMatch(
      /thick, mahogany\/sapele$/,
    );
  });

  it("lists only the mitered edges", () => {
    const top = summary(makeDesign({ joint: { type: "mitered", top: inches(0.5) } }));
    expect(top.lines[0]).toMatch(/^Mitered through dovetail \(miters: top 1⁄2″\)/);
    const both = summary(
      makeDesign({ joint: { type: "mitered", top: inches(0.5), bottom: inches(0.25) } }),
    );
    expect(both.lines[0]).toContain("(miters: bottom 1⁄4″, top 1⁄2″)");
  });

  it("works in millimeters", () => {
    expect(summary(makeDesign({ units: "mm" })).lines[0]).toContain("152.4 mm wide");
  });

  it("gives the proud and the chamfer used", () => {
    expect(summary(makeDesign({ proud: 0.125 })).lines).toContain(
      "Proud: 1⁄8″, ends chamfered 1⁄16″",
    );
    expect(summary(makeDesign({ proud: 0.125, chamfer: 0 })).lines).toContain("Proud: 1⁄8″");
    expect(summary(makeDesign()).lines.some((line) => line.startsWith("Proud"))).toBe(false);
  });
});
