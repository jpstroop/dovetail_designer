import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Design } from "../../src/core/design/design";
import { settle } from "../../src/core/design/design";
import type { Summary } from "../../src/core/summary";
import type { SummaryRow } from "../../src/core/summary";
import { SUMMARY_COLUMNS } from "../../src/core/summary";
import { boardLine } from "../../src/core/summary";
import { chamferPhrase } from "../../src/core/summary";
import { partName } from "../../src/core/summary";
import { summarize } from "../../src/core/summary";
import { formatLength } from "../../src/core/units/length";
import { fittedOf } from "../support/makeDesign";
import { halfTailJoint } from "../support/makeDesign";
import { inches } from "../support/makeDesign";
import { makeDesign } from "../support/makeDesign";

function summary(design: Design): Summary {
  return summarize(settle(design), fittedOf(design));
}

function named(row: SummaryRow): string {
  switch (row.kind) {
    case "pin":
    case "tail":
      return `${row.kind} ${row.number}`;
    case "plainMiter":
      return `plain miter ${row.edge}`;
  }
}

describe("summarize", () => {
  it("describes a through joint and lists its pins and tails", () => {
    const { lines, rows } = summary(makeDesign());
    expect(lines).toEqual([
      "Through dovetail, 1:7 slope (8.1°), 6″ wide",
      "Tail board: 1⁄2″ thick, ash",
      "Pin board: 3⁄4″ thick, walnut",
    ]);
    expect(rows).toHaveLength(9);
    const shown = rows.map((row) => [
      named(row),
      formatLength(row.from, "in"),
      formatLength(row.baseline, "in"),
      formatLength(row.end, "in"),
    ]);
    expect(shown[0]).toEqual(["pin 1", "0″", "1⁄4″", "~9⁄64″"]);
    expect(shown[1]).toEqual(["tail 1", "1⁄4″", "1″", "~1 7⁄32″"]);
    expect(shown.at(-1)?.[0]).toBe("pin 5");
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

  it("describes a mitered half-blind joint by its ends", () => {
    const butt = summary(makeDesign({ joint: { type: "mitered_half_blind" } }));
    expect(butt.lines[0]).toBe(
      "Mitered half-blind dovetail (butt ends), 1:7 slope (8.1°), 6″ wide",
    );
    const mixed = summary(
      makeDesign({
        joint: {
          type: "mitered_half_blind",
          top: inches(0.5),
          bottom: inches(0.75),
          bottomStyle: "half_tail",
        },
      }),
    );
    expect(mixed.lines[0]).toBe(
      "Mitered half-blind dovetail (top: half-pin miter 1⁄2″; bottom: half-tail miter 3⁄4″), " +
        "1:7 slope (8.1°), 6″ wide",
    );
    const one = summary(makeDesign({ joint: { type: "mitered_half_blind", top: inches(0.5) } }));
    expect(one.lines[0]).toMatch(/\(top: half-pin miter 1⁄2″; bottom: butt\)/);
  });

  it("describes a secret mitered joint by its lap and first pin, and lists its miters", () => {
    const joint = { type: "secret_mitered", lap: inches(0.25) } as const;
    const { lines, rows } = summary(makeDesign({ joint, layout: { type: "even" } }));
    expect(lines[0]).toBe(
      "Secret mitered dovetail with a 1⁄4″ lap on each board, first pin 9⁄16″ from each edge, " +
        "1:7 slope (8.1°), 6″ wide",
    );
    expect(rows.map(named)).toEqual([
      "plain miter bottom",
      "pin 1",
      "tail 1",
      "pin 2",
      "tail 2",
      "pin 3",
      "tail 3",
      "pin 4",
      "plain miter top",
    ]);
    expect(rows[0]?.from).toBe(0);
    expect(rows[0]?.baseline).toBeCloseTo(inches(0.5625), 9);
    expect(rows[0]?.end).toBeGreaterThan(rows[0]?.baseline ?? 0);
    expect(rows[1]?.baseline).toBeCloseTo(inches(0.375), 9);
    expect(rows[2]?.baseline).toBeCloseTo(inches(1.125), 9);
    expect(rows[8]?.from).toBeCloseTo(inches(5.4375), 9);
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

  it("lists half tails as tails, in order from the bottom edge", () => {
    const layout = { type: "even", tails: 3, pinWidth: inches(0.5) } as const;
    const { lines, rows } = summary(makeDesign({ joint: halfTailJoint(), layout }));
    expect(lines[0]).toContain("(miters: bottom 3⁄4″, top 3⁄4″; half tails at the miters)");
    expect(rows.map(named)).toEqual([
      "tail 1",
      "pin 1",
      "tail 2",
      "pin 2",
      "tail 3",
      "pin 3",
      "tail 4",
      "pin 4",
      "tail 5",
    ]);
    const [half, , full] = rows;
    expect(half?.from).toBeCloseTo(inches(0.75), 9);
    expect(half?.baseline).toBeCloseTo(inches(0.3125), 9);
    expect(full?.baseline).toBeCloseTo(inches(0.625), 9);
    const inset = inches(0.75) / 7;
    expect(half?.end).toBeCloseTo(inches(0.3125) + inset, 9);
    expect(full?.end).toBeCloseTo(inches(0.625) + 2 * inset, 9);
  });
});

describe("boardLine", () => {
  it("describes a board's thickness and wood", () => {
    expect(boardLine("Pin board", { thickness: 19.05, species: "#123456" }, "in")).toBe(
      "Pin board: 3⁄4″ thick, #123456",
    );
  });
});

describe("chamferPhrase", () => {
  it("says how far the ends are chamfered, or nothing when they aren't", () => {
    expect(chamferPhrase(inches(1 / 16), "in")).toBe(", ends chamfered 1⁄16″");
    expect(chamferPhrase(0, "in")).toBe("");
    expect(chamferPhrase(undefined, "in")).toBe("");
  });
});

describe("partName", () => {
  it("names pins and tails by number and plain miters by their edges", () => {
    const at = { from: 0, baseline: 1, end: 1 };
    expect(partName({ ...at, kind: "pin", number: 2 })).toBe("Pin 2");
    expect(partName({ ...at, kind: "tail", number: 1 })).toBe("Tail 1");
    expect(partName({ ...at, kind: "plainMiter", edge: "bottom" })).toBe("Bottom miter");
    expect(partName({ ...at, kind: "plainMiter", edge: "top" })).toBe("Top miter");
  });

  it("heads the pin and tail table's columns", () => {
    expect(SUMMARY_COLUMNS).toEqual([
      "Part",
      "From the bottom edge",
      "At the baseline",
      "At the end",
    ]);
  });
});
