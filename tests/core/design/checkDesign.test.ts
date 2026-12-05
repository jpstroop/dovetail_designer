import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { checkDesign } from "../../../src/core/design/checkDesign";
import { checkFields } from "../../../src/core/design/checkDesign";
import type { Design } from "../../../src/core/design/design";
import type { Joint } from "../../../src/core/joint/joint";
import type { Layout } from "../../../src/core/layout/layout";
import { inches } from "../../makeDesign";
import { makeDesign } from "../../makeDesign";

function withLayout(layout: Layout): Design {
  return makeDesign({ layout });
}

describe("checkFields", () => {
  it("accepts a design whose fields are each in range", () => {
    expect(() => {
      checkFields(makeDesign());
    }).not.toThrow();
  });

  it.each<[string, Design, RegExp]>([
    ["no width", makeDesign({ width: 0 }), /^width: must be greater than zero$/],
    ["a width that isn't a number", { ...makeDesign(), width: Number.NaN }, /^width: must be/],
    ["a flat slope", { ...makeDesign(), slope: 0 }, /^slope: must be greater than zero$/],
    ["an endless slope", { ...makeDesign(), slope: Infinity }, /^slope: must be greater/],
    ["a negative proud", { ...makeDesign(), proud: -1 }, /^proud: must not be negative$/],
    ["a negative chamfer", { ...makeDesign(), chamfer: -1 }, /^chamfer: must not be negative$/],
    ["a board with no thickness", makeDesign({ tailThickness: 0 }), /^tail_board.thickness: must/],
    [
      "an unknown species",
      { ...makeDesign(), pinBoard: { species: "zebrawood" } },
      /^pin_board.species: unknown species "zebrawood"/,
    ],
    [
      "no lap",
      makeDesign({ joint: { type: "half_blind", lap: 0 } }),
      /^joint.lap: must be greater than zero$/,
    ],
    [
      "a mitered joint without miters",
      makeDesign({ joint: { type: "mitered" } }),
      /^joint: a mitered joint needs a top miter, a bottom miter or both$/,
    ],
    ["no top miter", makeDesign({ joint: { type: "mitered", top: 0 } }), /^joint.top: must/],
    [
      "no bottom miter",
      makeDesign({ joint: { type: "mitered", top: 1, bottom: 0 } }),
      /^joint.bottom: must/,
    ],
    [
      "a top miter on a half-tail mitered half-blind joint",
      makeDesign({ joint: { type: "mitered_half_blind", top: 10 } }),
      /^joint.top: only a half-pin miter has a width; a half tail runs to the edge$/,
    ],
    [
      "a bottom miter on a half-tail mitered half-blind joint",
      makeDesign({ joint: { type: "mitered_half_blind", miterStyle: "half_tail", bottom: 10 } }),
      /^joint.bottom: only a half-pin miter has a width; a half tail runs to the edge$/,
    ],
    [
      "no top band on a half-pin mitered half-blind joint",
      makeDesign({ joint: { type: "mitered_half_blind", miterStyle: "half_pin", top: 0 } }),
      /^joint.top: must be greater than zero$/,
    ],
    [
      "no bottom band on a half-pin mitered half-blind joint",
      makeDesign({ joint: { type: "mitered_half_blind", miterStyle: "half_pin", bottom: -1 } }),
      /^joint.bottom: must be greater than zero$/,
    ],
    [
      "no tails",
      withLayout({ type: "even", tails: 0 }),
      /^layout.tails: must be a whole number of at least 1$/,
    ],
    ["part of a tail", withLayout({ type: "even", tails: 1.5 }), /^layout.tails: must be a whole/],
    ["no end pins", withLayout({ type: "even", endPinWidth: 0 }), /^layout.end_pin_width: must/],
    ["no even pins", withLayout({ type: "even", pinWidth: 0 }), /^layout.pin_width: must/],
    ["no London pins", withLayout({ type: "london", pinWidth: 0 }), /^layout.pin_width: must/],
    ["no graduated pins", withLayout({ type: "graduated", pinWidth: 0 }), /^layout.pin_width/],
    ["a flat grading", withLayout({ type: "graduated", ratio: 0 }), /^layout.ratio: must be/],
    ["a negative seed", withLayout({ type: "random", seed: -1 }), /^layout.seed: must be a whole/],
    ["no narrowest pin", withLayout({ type: "random", pinWidthMin: 0 }), /^layout.pin_width_min/],
    ["no widest pin", withLayout({ type: "random", pinWidthMax: 0 }), /^layout.pin_width_max/],
    [
      "too much variation",
      withLayout({ type: "random", variation: 1 }),
      /^layout.variation: must be at least 0 and less than 1$/,
    ],
    ["negative variation", withLayout({ type: "random", variation: -0.1 }), /^layout.variation/],
    [
      "a single custom pin",
      withLayout({ type: "custom", pinWidths: [4] }),
      /^layout.pin_widths: needs at least 2 pins$/,
    ],
    [
      "a custom pin with no width",
      withLayout({ type: "custom", pinWidths: [4, 0] }),
      /^layout.pin_widths.1: must be greater than zero$/,
    ],
    [
      "the wrong number of weights",
      withLayout({ type: "custom", pinWidths: [4, 4], tailWeights: [1, 1] }),
      /^layout.tail_weights: needs exactly one fewer entry than pin_widths$/,
    ],
    [
      "too few weights for a half tail",
      {
        ...withLayout({ type: "custom", pinWidths: [4, 4, 4], tailWeights: [1, 1] }),
        joint: { type: "mitered", top: 10, miterStyle: "half_tail" },
      },
      /^layout.tail_weights: needs 3 entries, one for each tail: one fewer than pin_widths, plus one for the half tail$/,
    ],
    [
      "too few weights for two half tails",
      {
        ...withLayout({ type: "custom", pinWidths: [4, 4], tailWeights: [1, 1] }),
        joint: { type: "mitered", top: 10, bottom: 10, miterStyle: "half_tail" },
      },
      /^layout.tail_weights: needs 3 entries, one for each tail: one fewer than pin_widths, plus two for the half tails$/,
    ],
    [
      "a weightless tail",
      withLayout({ type: "custom", pinWidths: [4, 4, 4], tailWeights: [1, 0] }),
      /^layout.tail_weights.1: must be greater than zero$/,
    ],
  ])("rejects %s", (_, design, message) => {
    expect(() => {
      checkFields(design);
    }).toThrow(message);
  });

  it("accepts every kind of layout in range", () => {
    const layouts: ReadonlyArray<Layout> = [
      { type: "graduated", tails: 3, pinWidth: 9, ratio: 1.5, endPins: "full" },
      { type: "london", endPinWidth: 6 },
      { type: "random", seed: 3, pinWidthMin: 4, pinWidthMax: 9, variation: 0 },
      { type: "custom", pinWidths: [4, 8, 4] },
      { type: "custom", pinWidths: [4, 8, 4], tailWeights: [1, 2] },
    ];
    for (const layout of layouts) {
      expect(() => {
        checkFields(withLayout(layout));
      }).not.toThrow();
    }
  });

  it("leaves the rules between fields alone", () => {
    expect(() => {
      checkFields(makeDesign({ joint: { type: "half_blind", lap: inches(1) } }));
    }).not.toThrow();
  });
});

describe("checkDesign", () => {
  it("accepts a design that keeps the rules between fields", () => {
    expect(() => {
      checkDesign(makeDesign({ joint: { type: "half_blind", lap: inches(0.25) }, proud: 0.125 }));
    }).not.toThrow();
  });

  it("checks each field", () => {
    expect(() => {
      checkDesign(makeDesign({ width: 0 }));
    }).toThrow(/^width/);
  });

  it("rejects an upside-down random range", () => {
    expect(() => {
      checkDesign(withLayout({ type: "random", pinWidthMin: 5, pinWidthMax: 4 }));
    }).toThrow(/^layout: pin_width_max must not be less than pin_width_min$/);
  });

  it("accepts an equal random range", () => {
    expect(() => {
      checkDesign(withLayout({ type: "random", pinWidthMin: 5, pinWidthMax: 5 }));
    }).not.toThrow();
  });

  it("rejects a lap as thick as the pin board", () => {
    expect(() => {
      checkDesign(makeDesign({ joint: { type: "half_blind", lap: inches(0.75) } }));
    }).toThrow(/^lap \(3⁄4″\) must be thinner than the pin board \(3⁄4″\)$/);
  });

  it("rejects a lap as thick as the default pin board", () => {
    const design = {
      ...makeDesign({ joint: { type: "half_blind", lap: inches(0.75) } }),
      pinBoard: {},
    };
    expect(() => {
      checkDesign(design);
    }).toThrow(/^lap/);
  });

  it("accepts miters that leave room", () => {
    const joint: Joint = { type: "mitered", top: inches(1), bottom: inches(1) };
    expect(() => {
      checkDesign(makeDesign({ joint }));
    }).not.toThrow();
  });

  it.each([[{ top: inches(6) }], [{ bottom: inches(6) }]])(
    "rejects miters %j covering the width",
    (miters) => {
      expect(() => {
        checkDesign(makeDesign({ joint: { type: "mitered", ...miters } }));
      }).toThrow(/^miters leave no width for the dovetails$/);
    },
  );

  it.each<Joint>([{ type: "mitered", top: inches(1) }, { type: "mitered_half_blind" }])(
    "rejects boards of different thickness for a $type joint",
    (joint) => {
      expect(() => {
        checkDesign(makeDesign({ joint, tailThickness: 0.5, pinThickness: 0.75 }));
      }).toThrow(
        /^pin_board.thickness: a mitered joint needs both boards the same thickness; make the pin board 1⁄2″, like the tail board$/,
      );
    },
  );

  it("lets a board left out take the other's thickness for a joint with a miter", () => {
    const set = makeDesign({ joint: { type: "mitered_half_blind" }, tailThickness: 0.5 });
    expect(() => {
      checkDesign({ ...set, pinBoard: {} });
    }).not.toThrow();
    expect(() => {
      checkDesign({ ...set, tailBoard: {}, pinBoard: { thickness: inches(0.625) } });
    }).not.toThrow();
  });

  it("accepts boards of different thickness without a miter", () => {
    expect(() => {
      checkDesign(makeDesign({ tailThickness: 0.5, pinThickness: 0.75 }));
    }).not.toThrow();
  });

  it("accepts a half-pin mitered half-blind joint's bands, set or suggested, that leave room", () => {
    const joint: Joint = { type: "mitered_half_blind", miterStyle: "half_pin", top: inches(1) };
    expect(() => {
      checkDesign(makeDesign({ joint }));
    }).not.toThrow();
  });

  it("rejects a half-pin mitered half-blind joint's bands covering the width", () => {
    const joint: Joint = {
      type: "mitered_half_blind",
      miterStyle: "half_pin",
      bottom: inches(6),
    };
    expect(() => {
      checkDesign(makeDesign({ joint }));
    }).toThrow(/^miters leave no width for the dovetails$/);
  });

  it("rejects a proud or a chamfer on a mitered half-blind joint", () => {
    const joint: Joint = { type: "mitered_half_blind" };
    expect(() => {
      checkDesign(makeDesign({ joint, proud: 1 / 16 }));
    }).toThrow(/^proud: nothing stands proud on a mitered half-blind joint; use 0$/);
    expect(() => {
      checkDesign(makeDesign({ joint, chamfer: 1 / 32 }));
    }).toThrow(
      /^chamfer: nothing stands proud on a mitered half-blind joint, so there is nothing to chamfer$/,
    );
    expect(() => {
      checkDesign(makeDesign({ joint, proud: 0, chamfer: 0 }));
    }).not.toThrow();
  });

  it("rejects a chamfer as deep as the proud", () => {
    expect(() => {
      checkDesign(makeDesign({ proud: 0.125, chamfer: 0.125 }));
    }).toThrow(/^chamfer \(1⁄8″\) must be less than the proud \(1⁄8″\)$/);
  });

  it("rejects a chamfer without a proud", () => {
    expect(() => {
      checkDesign(makeDesign({ chamfer: 1 / 16 }));
    }).toThrow(/^chamfer needs proud: only ends that stand proud are chamfered$/);
  });

  it("accepts no chamfer and no proud", () => {
    expect(() => {
      checkDesign(makeDesign({ chamfer: 0 }));
    }).not.toThrow();
  });
});
