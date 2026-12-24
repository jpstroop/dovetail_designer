import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CONFIG } from "../../../src/core/config";
import type { Design } from "../../../src/core/design/design";
import { settle } from "../../../src/core/design/design";
import type { Fitted } from "../../../src/core/evaluate";
import { evaluate } from "../../../src/core/evaluate";
import { jointLayoutDefaults } from "../../../src/core/joint/fitJoint";
import type { Joint } from "../../../src/core/joint/joint";
import { nothingProud } from "../../../src/core/joint/joint";
import type { EndPinFields } from "../../../src/core/layout/layout";
import type { RandomLayout } from "../../../src/core/layout/layout";
import type { RandomEndPins } from "../../../src/core/layout/layoutDefaults";
import { pinRange } from "../../../src/core/layout/layoutDefaults";
import { randomEndPins } from "../../../src/core/layout/layoutDefaults";
import { randomTails } from "../../../src/core/layout/randomTails";
import type { TailPlacement } from "../../../src/core/layout/randomTails";
import { edgesAt } from "../../../src/core/layout/pinLayout";
import type { Units } from "../../../src/core/units/length";
import { inches } from "../../support/makeDesign";
import { TOLERANCE } from "../../support/onStep";
import { onStep } from "../../support/onStep";

const SWEEP_JOINTS: ReadonlyArray<Joint> = [
  { type: "through" },
  { type: "half_blind", lap: inches(3 / 16) },
  { type: "mitered", top: inches(1 / 2), bottom: inches(1 / 2) },
  { type: "mitered", top: inches(1 / 2), bottom: inches(1 / 2), miterStyle: "half_tail" },
  { type: "mitered", bottom: inches(1 / 2), miterStyle: "half_tail" },
  { type: "mitered_half_blind" },
  {
    type: "mitered_half_blind",
    top: inches(1 / 2),
    bottom: inches(1 / 4),
    topStyle: "half_tail",
    bottomStyle: "half_tail",
  },
];

const SWEEP_END_PINS: ReadonlyArray<EndPinFields> = [
  { endPins: "half" },
  { endPins: "full" },
  { endPins: "custom", endPinWidth: inches(1 / 32) },
];

type SweepPins = Pick<RandomLayout, "samePins" | "pinWidth" | "pinWidthMin" | "pinWidthMax">;

function varied(min: number | undefined, max: number | undefined): SweepPins {
  return {
    samePins: false,
    pinWidthMin: min === undefined ? undefined : inches(min),
    pinWidthMax: max === undefined ? undefined : inches(max),
  };
}

const RULED_PINS: ReadonlyArray<SweepPins> = [
  varied(undefined, undefined),
  varied(1 / 8, 1 / 4),
  varied(1 / 4, 1),
  {},
  { pinWidth: inches(1 / 4) },
];

type PinMode = "varied" | "same";

const SWEEP_PINS: Readonly<Record<PinMode, ReadonlyArray<SweepPins>>> = {
  varied: [varied(1 / 32, 1 / 32), ...RULED_PINS.filter((pins) => pins.samePins === false)],
  same: [{ pinWidth: inches(1 / 32) }, ...RULED_PINS.filter((pins) => pins.samePins !== false)],
};

interface SweepBoard {
  readonly width: number;
  readonly units: Units;
  readonly thickness?: number;
  readonly slope?: number;
  readonly proud?: number;
}

function sweepDesign(joint: Joint, board: SweepBoard, layout: RandomLayout): Design {
  const thickness = inches(board.thickness ?? 3 / 4);
  return {
    units: board.units,
    width: inches(board.width),
    proud: inches(board.proud ?? 0),
    slope: board.slope,
    tailBoard: { thickness },
    pinBoard: { thickness },
    joint,
    layout,
  };
}

function lowestEven(design: Design, layout: RandomLayout, end: keyof RandomEndPins): Design {
  const defaults = jointLayoutDefaults(settle(design));
  return {
    ...design,
    layout: {
      type: "even",
      tails: layout.tails,
      pinWidth: pinRange(layout, defaults).low,
      endPins: "custom",
      endPinWidth: randomEndPins(layout, defaults)[end],
    },
  };
}

function widestEven(design: Design, layout: RandomLayout): Design {
  const defaults = jointLayoutDefaults(settle(design));
  const pinWidth = pinRange(layout, defaults).high;
  const tails = layout.tails;
  return {
    ...design,
    layout:
      layout.endPins === "custom"
        ? { type: "even", tails, pinWidth, endPins: "custom", endPinWidth: layout.endPinWidth }
        : { type: "even", tails, pinWidth, endPins: layout.endPins },
  };
}

function evenFits(design: Design, layout: RandomLayout): boolean {
  return [lowestEven(design, layout, "least"), widestEven(design, layout)].some(
    (even) => evaluate(even).kind === "fitted",
  );
}

function fitsWith(result: Fitted, end: keyof RandomEndPins, placement: TailPlacement): boolean {
  const { layout } = result.design;
  if (layout.type !== "random") {
    return false;
  }
  const defaults = jointLayoutDefaults(result.design);
  return (
    randomTails(layout, defaults, randomEndPins(layout, defaults)[end], placement) !== undefined
  );
}

function wantedFits(result: Fitted): boolean {
  return fitsWith(result, "wanted", result.layout.ruler === undefined ? "free" : "ruler");
}

function missedRuler(result: Fitted): string | undefined {
  return result.layout.ruler === undefined &&
    (fitsWith(result, "wanted", "ruler") || fitsWith(result, "least", "ruler"))
    ? "the tails would fit on a ruler"
    : undefined;
}

function unevenPins({ design, layout }: Fitted): string | undefined {
  if (design.layout.type !== "random" || design.layout.samePins === false) {
    return undefined;
  }
  const widths = layout.pins
    .filter((pin) => !(pin.straightLow || pin.straightHigh))
    .map((pin) => pin.high - pin.low);
  const spread = Math.max(...widths, 0) - Math.min(...widths, Infinity);
  return widths.length > 1 && spread > TOLERANCE ? `interior pins differ by ${spread}` : undefined;
}

function readingProblem({ design, layout, ruler }: Fitted): string | undefined {
  const { readings } = ruler;
  if (layout.ruler === undefined) {
    return undefined;
  }
  if (readings.span !== layout.ruler.span || readings.step !== layout.ruler.step) {
    return "the ruler drawn isn't the one the tails were fitted to";
  }
  if (readings.offBy !== 0) {
    return `a center is ${readings.offBy} off its reading`;
  }
  const scale = readings.span / design.width;
  const off = readings.tails.find(({ center }) => !onStep(center.at * scale, readings.step));
  return off === undefined ? undefined : `a center reads ${off.center.at * scale}`;
}

const SWEEP_BOARDS: ReadonlyArray<SweepBoard> = [
  { width: 2, units: "in" },
  { width: 6, units: "mm" },
  { width: 12, units: "in" },
  { width: 1.5, units: "in", thickness: 1 / 4 },
];

function sweepLayouts(variation: number, mode: PinMode): ReadonlyArray<RandomLayout> {
  return [1, 3, 7].flatMap((tails) =>
    SWEEP_PINS[mode].flatMap((pins) =>
      SWEEP_END_PINS.map((ends): RandomLayout => ({
        type: "random",
        tails,
        variation,
        ...pins,
        ...ends,
      })),
    ),
  );
}

function sweepDesigns(joint: Joint, variation: number, mode: PinMode): ReadonlyArray<Design> {
  const layouts = sweepLayouts(variation, mode);
  return SWEEP_BOARDS.flatMap((board) =>
    (nothingProud(joint) ? [0] : [0, 1 / 8]).flatMap((proud) =>
      layouts.map((layout) => sweepDesign(joint, { ...board, proud }, layout)),
    ),
  ).map((design, index) => ({ ...design, layout: { ...design.layout, seed: index % 7 } }));
}

const NAMED_JOINTS = SWEEP_JOINTS.map((joint) => [JSON.stringify(joint), joint] as const);

const SWEEP_VARIATIONS: ReadonlyArray<number> = [0, 0.5, 0.95];

const MARKED_SHARES: Readonly<Record<PinMode, ReadonlyArray<ReadonlyArray<number>>>> = {
  varied: [
    [0.6, 0.85, 0.85],
    [0.65, 0.85, 0.85],
    [0.65, 0.9, 0.9],
    [0.35, 0.9, 0.9],
    [0, 0.4, 0.45],
    [0.65, 0.85, 0.85],
    [0.15, 0.55, 0.6],
  ],
  same: [
    [0.4, 0.85, 0.85],
    [0.45, 0.85, 0.85],
    [0.45, 0.9, 0.9],
    [0, 0.9, 0.9],
    [0, 0.05, 0.05],
    [0.45, 0.85, 0.85],
    [0, 0.4, 0.4],
  ],
};

const PIN_MODES: ReadonlyArray<PinMode> = ["varied", "same"];

const MARKED_SWEEPS = NAMED_JOINTS.flatMap(([name, joint], index) =>
  PIN_MODES.flatMap((mode) =>
    SWEEP_VARIATIONS.map(
      (variation, at) =>
        [name, mode, variation, joint, MARKED_SHARES[mode][index]?.[at] ?? 1] as const,
    ),
  ),
);

const NARROWED_SHARES: Readonly<Record<PinMode, number>> = { varied: 0.3, same: 0.35 };

const NEEDLE_SWEEPS = NAMED_JOINTS.flatMap(([name, joint]) =>
  (["in", "mm"] as const).flatMap((units) =>
    [undefined, false].map((samePins) => [name, units, samePins, joint] as const),
  ),
);

const NEEDLE_BOARDS: ReadonlyArray<SweepBoard> = [2, 6, 12].flatMap((width) =>
  (["in", "mm"] as const).flatMap((units) =>
    [1 / 4, 3 / 8, 3 / 4].flatMap((thickness) =>
      [4, 6, 7].map((slope): SweepBoard => ({ width, units, thickness, slope })),
    ),
  ),
);

describe("random layouts the controls can set", () => {
  it.each(MARKED_SWEEPS)(
    "fit wherever an even layout at either end of the pin range fits, on the ruler's marks: %s, %s pins, variation %f",
    (_, mode, variation, joint, share) => {
      const failures: Array<string> = [];
      let checked = 0;
      let marked = 0;
      for (const design of sweepDesigns(joint, variation, mode)) {
        const result = evaluate(design);
        if (result.kind === "failed") {
          if (design.layout.type === "random" && evenFits(design, design.layout)) {
            failures.push(`${JSON.stringify(design)}: ${result.message}`);
          }
          continue;
        }
        checked += 1;
        const problem = readingProblem(result) ?? unevenPins(result);
        if (problem !== undefined) {
          failures.push(`${JSON.stringify(design)}: ${problem}`);
        }
        marked += Number(result.layout.ruler !== undefined);
      }
      expect(failures).toEqual([]);
      expect(checked).toBeGreaterThan(75);
      expect(marked).toBeGreaterThanOrEqual(checked * share);
    },
  );

  it.each([
    [{ type: "through" }, { width: 1, units: "in", thickness: 3 / 8, slope: 4, proud: 1 / 4 }],
    [
      { type: "mitered", top: inches(1 / 4), bottom: inches(1 / 4) },
      { width: 1, units: "in", thickness: 1 / 8, slope: 4 },
    ],
  ] satisfies ReadonlyArray<readonly [Joint, SweepBoard]>)(
    "fit two tails that have no room beside wider end pins, beside plain ones: %j",
    (joint, board) => {
      const layout: RandomLayout = { type: "random", tails: 2, seed: 1, endPins: "half" };
      const design = sweepDesign(joint, board, layout);
      const defaults = jointLayoutDefaults(settle(design));
      const { wanted } = randomEndPins(layout, defaults);
      for (const placement of ["ruler", "free"] as const) {
        expect(randomTails(layout, defaults, wanted, placement)).toBeUndefined();
      }
      expect(evaluate(widestEven(design, layout)).kind).toBe("fitted");
      expect(evaluate(design).kind).toBe("fitted");
    },
  );

  it.each([
    [8, 3 / 8, 2],
    [3, 1 / 4, 12],
    [1.5, 1 / 4, 2],
  ])(
    "put the tails on the ruler with plain end pins before off it with wider ones: %f″ wide",
    (width, thickness, tails) => {
      const layout: RandomLayout = { type: "random", tails, seed: 1 };
      const result = evaluate(
        sweepDesign({ type: "through" }, { width, units: "in", thickness }, layout),
      );
      if (result.kind === "failed") {
        throw new Error(result.message);
      }
      expect(result.layout.ruler).toBeDefined();
      expect(readingProblem(result)).toBeUndefined();
    },
  );

  it("fit a narrow mitered joint in thin boards where an even layout of the widest pins fits", () => {
    const joint: Joint = { type: "mitered", top: inches(1 / 4), bottom: inches(1 / 4) };
    const board: SweepBoard = { width: 1.5, units: "in", thickness: 1 / 4 };
    const layout: RandomLayout = { type: "random", tails: 5 };
    const design = sweepDesign(joint, board, layout);
    expect(evaluate(widestEven(design, layout)).kind).toBe("fitted");
    expect(evaluate(design).kind).toBe("fitted");
  });

  it.each(
    (["in", "mm"] as const).flatMap((units) =>
      RULED_PINS.map((pins) => [units, JSON.stringify(pins), pins] as const),
    ),
  )("fit wide boards with few tails to the ruler: %s, %s", (units, _, pins) => {
    const failures: Array<string> = [];
    for (const width of [18, 24]) {
      for (const tails of [2, 3, 4]) {
        for (const variation of [0, 0.5, 0.95]) {
          for (const seed of [0, 1, 2, 3, 4, 5, 6]) {
            const layout: RandomLayout = { type: "random", tails, variation, seed, ...pins };
            const design = sweepDesign({ type: "through" }, { width, units }, layout);
            const result = evaluate(design);
            const problem =
              result.kind === "failed"
                ? result.message
                : result.layout.ruler === undefined
                  ? "no ruler"
                  : readingProblem(result);
            if (problem !== undefined) {
              failures.push(`${JSON.stringify(design)}: ${problem}`);
            }
          }
        }
      }
    }
    expect(failures).toEqual([]);
  });

  it.each(NEEDLE_SWEEPS)(
    "keep 1⁄8″ or 3 mm at the end of the tail board by default, end pins wherever that fits: %s, %s, same pins %s",
    (_, units, samePins, joint) => {
      const failures: Array<string> = [];
      let laid = 0;
      let narrowed = 0;
      for (const board of NEEDLE_BOARDS.filter((each) => each.units === units)) {
        for (const proud of nothingProud(joint) ? [0] : [0, 1 / 8, 1 / 4]) {
          for (const tails of [undefined, 3, 7]) {
            for (const seed of [0, 1]) {
              const layout: RandomLayout = { type: "random", tails, seed, samePins };
              const design = sweepDesign(joint, { ...board, proud }, layout);
              const result = evaluate(design);
              if (result.kind === "failed") {
                if (evenFits(design, layout)) {
                  failures.push(`${JSON.stringify(design)}: ${result.message}`);
                }
                continue;
              }
              laid += 1;
              const missed = missedRuler(result) ?? unevenPins(result);
              if (missed !== undefined) {
                failures.push(`${JSON.stringify(design)}: ${missed}`);
              }
              const floor = CONFIG.randomPinEnd[board.units] - TOLERANCE;
              const { cutInset } = jointLayoutDefaults(result.design);
              for (const pin of result.layout.pins) {
                const [low, high] = edgesAt(pin, cutInset);
                if (high - low >= floor) {
                  continue;
                }
                if ((pin.straightLow || pin.straightHigh) && !wantedFits(result)) {
                  narrowed += 1;
                  break;
                }
                failures.push(`${JSON.stringify(design)}: a pin keeps ${high - low}`);
                break;
              }
            }
          }
        }
      }
      expect(failures).toEqual([]);
      expect(laid).toBeGreaterThan(100);
      expect(narrowed).toBeLessThan(laid * NARROWED_SHARES[samePins === false ? "varied" : "same"]);
    },
  );

  it("take a narrowest pin set below the default down to what can be cut", () => {
    const least = inches(1 / 64 + 1.5 / 7);
    let needle = Infinity;
    for (const seed of [0, 1, 2, 3, 4, 5, 6, 7]) {
      const layout: RandomLayout = { type: "random", samePins: false, seed, pinWidthMin: least };
      const result = evaluate(sweepDesign({ type: "through" }, { width: 6, units: "in" }, layout));
      if (result.kind === "failed") {
        throw new Error(result.message);
      }
      for (const pin of result.layout.pins.slice(1, -1)) {
        expect(pin.high - pin.low).toBeGreaterThanOrEqual(least - TOLERANCE);
        const [low, high] = edgesAt(pin, result.layout.inset);
        needle = Math.min(needle, high - low);
      }
    }
    expect(needle).toBeLessThan(CONFIG.randomPinEnd.in / 2);
    expect(needle).toBeGreaterThanOrEqual(CONFIG.minGap - TOLERANCE);
  });

  it("fit a narrow mitered joint with half tails at no variation", () => {
    const layout: RandomLayout = { type: "random", seed: 5, variation: 0 };
    const joint: Joint = {
      type: "mitered",
      top: inches(1 / 2),
      bottom: inches(1 / 2),
      miterStyle: "half_tail",
    };
    const result = evaluate(sweepDesign(joint, { width: 2, units: "in" }, layout));
    expect(result.kind).toBe("fitted");
  });
});
