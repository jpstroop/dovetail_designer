import { CONFIG } from "../config";
import type { SettledDesign } from "../design/design";
import { DesignError } from "../design/designError";
import type { PinLayout } from "../layout/pinLayout";
import { edgesAt } from "../layout/pinLayout";
import { formatLength } from "../units/length";
import { roundedDown } from "../units/length";
import type { JointFrame } from "./jointFrame";

interface ProudEnd {
  readonly width: number;
  readonly name: string;
}

function before(a: ProudEnd, b: ProudEnd): boolean {
  return a.width < b.width || (a.width === b.width && a.name < b.name);
}

function narrowest(design: SettledDesign, frame: JointFrame, layout: PinLayout): ProudEnd {
  const ends: ReadonlyArray<ProudEnd> = [
    ...layout.pins.map((pin, index): ProudEnd => {
      const [low, high] = edgesAt(pin, layout.inset);
      return { width: high - low, name: `pin ${index + 1}` };
    }),
    { width: design.pinBoard.thickness - frame.lap, name: "the pin board" },
    ...(frame.lap > 0 ? [{ width: frame.lap, name: "the lap" }] : []),
    ...(frame.tailProud > 0
      ? [
          ...layout.tails.map(({ low, high }, index) => ({
            width: high - low,
            name: `tail ${index + 1}`,
          })),
          { width: design.tailBoard.thickness, name: "the tail board" },
        ]
      : []),
  ];
  return ends.reduce((least, end) => (before(end, least) ? end : least));
}

/** The chamfer around the proud ends, and the one suggested for them. */
export interface ProudChamfer {
  /** The chamfer given, or the suggested one when none is. */
  readonly chamfer: number;
  /** The chamfer when none is given. */
  readonly suggestedChamfer: number;
}

/**
 * The chamfer around each proud end, sized to fit every one of them, with the chamfer suggested
 * when none is given. Chamfers on the two sides of a proud end mustn't meet, so none can be more
 * than `CONFIG.chamferFitRatio` of the narrowest proud end's width, and a chamfer as deep as the
 * proud would leave nothing to cut from, so none can be more than `CONFIG.chamferProudRatio` of it.
 * Left out, the chamfer is `CONFIG.chamferDefaultRatio` of the proud, made smaller if a narrow end
 * needs it and rounded down to a size that prints exactly; given, it must fit within both limits,
 * or this throws a {@link DesignError}. Nothing proud means no chamfer.
 */
export function proudChamfer(
  design: SettledDesign,
  frame: JointFrame,
  layout: PinLayout,
): ProudChamfer {
  const { units, proud, chamfer } = design;
  if (proud <= 0) {
    return { chamfer: 0, suggestedChamfer: 0 };
  }
  const end = narrowest(design, frame, layout);
  const fit: ProudEnd = {
    width: roundedDown(end.width * CONFIG.chamferFitRatio, units),
    name:
      `the proud end of ${end.name}, ` +
      `which is ${formatLength(end.width, units)} at its narrowest`,
  };
  const deep: ProudEnd = {
    width: roundedDown(proud * CONFIG.chamferProudRatio, units),
    name: "inside the proud",
  };
  const limit = before(fit, deep) ? fit : deep;
  const suggestedChamfer = Math.min(
    roundedDown(proud * CONFIG.chamferDefaultRatio, units),
    limit.width,
  );
  if (chamfer === undefined) {
    return { chamfer: suggestedChamfer, suggestedChamfer };
  }
  if (chamfer > limit.width) {
    throw new DesignError(
      `a ${formatLength(chamfer, units)} chamfer doesn't fit ${limit.name}; use at most ` +
        formatLength(limit.width, units),
    );
  }
  return { chamfer, suggestedChamfer };
}
