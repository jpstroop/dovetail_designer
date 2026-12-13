import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { checkDesign } from "../../../src/core/design/checkDesign";
import type { Design } from "../../../src/core/design/design";
import { settle } from "../../../src/core/design/design";
import type { Joint } from "../../../src/core/joint/joint";
import type { Layout } from "../../../src/core/layout/layout";
import { inches } from "../../support/makeDesign";
import { makeDesign } from "../../support/makeDesign";
import { problemOf } from "../../support/problemOf";
import { secretJoint } from "../../support/makeDesign";

function withLayout(layout: Layout): Design {
  return makeDesign({ layout });
}

describe("checkDesign", () => {
  it("accepts a design that keeps the rules between fields, filling in its defaults", () => {
    const design = makeDesign({ joint: { type: "half_blind", lap: inches(0.25) }, proud: 0.125 });
    expect(checkDesign(design)).toEqual(settle(design));
  });

  it("checks each field", () => {
    expect(
      problemOf(() => {
        checkDesign(makeDesign({ width: 0 }));
      }),
    ).toMatch(/^width/);
  });

  const longPins = Array.from({ length: 1002 }, () => 1);

  it.each<[string, Design, RegExp]>([
    ["a width over 1000″", makeDesign({ width: 1000.5 }), /^width: must be at most 1000″$/],
    [
      "a lap over 25400 mm",
      makeDesign({ units: "mm", joint: { type: "half_blind", lap: inches(1001) } }),
      /^joint.lap: must be at most 25400 mm$/,
    ],
    ["a proud over 1000″", makeDesign({ proud: 1001 }), /^proud: must be at most 1000″$/],
    [
      "a slope flatter than 1:0.001",
      { ...makeDesign(), slope: 0.0009 },
      /^slope: must be no flatter than 1:0.001$/,
    ],
    [
      "more than 1000 tails",
      withLayout({ type: "even", tails: 1001 }),
      /^layout.tails: must be at most 1000$/,
    ],
    [
      "more than 1001 custom pins",
      withLayout({ type: "custom", pinWidths: longPins }),
      /^layout.pin_widths: must have at most 1001 pins$/,
    ],
  ])("rejects %s, which can't be worked out", (_, design, message) => {
    expect(
      problemOf(() => {
        checkDesign(design);
      }),
    ).toMatch(message);
  });

  it("accepts the largest design that can be worked out", () => {
    expect(() => {
      checkDesign({
        ...withLayout({ type: "even", tails: 1000 }),
        width: inches(1000),
        slope: 0.001,
      });
    }).not.toThrow();
  });

  it("rejects an upside-down random range", () => {
    expect(
      problemOf(() => {
        checkDesign(
          withLayout({ type: "random", samePins: false, pinWidthMin: 5, pinWidthMax: 4 }),
        );
      }),
    ).toMatch(/^layout: pin_width_max must not be less than pin_width_min$/);
  });

  it("accepts an equal random range", () => {
    expect(() => {
      checkDesign(withLayout({ type: "random", samePins: false, pinWidthMin: 5, pinWidthMax: 5 }));
    }).not.toThrow();
  });

  it("rejects a lap as thick as the pin board", () => {
    expect(
      problemOf(() => {
        checkDesign(makeDesign({ joint: { type: "half_blind", lap: inches(0.75) } }));
      }),
    ).toMatch(/^lap \(3⁄4″\) must be thinner than the pin board \(3⁄4″\)$/);
  });

  it("rejects a lap as thick as the default pin board", () => {
    const design = {
      ...makeDesign({ joint: { type: "half_blind", lap: inches(0.75) } }),
      pinBoard: {},
    };
    expect(
      problemOf(() => {
        checkDesign(design);
      }),
    ).toMatch(/^lap/);
  });

  it("rejects a secret mitered lap as thick as the boards", () => {
    expect(
      problemOf(() => {
        checkDesign(makeDesign({ joint: secretJoint(0.75) }));
      }),
    ).toMatch(/^joint.lap: lap \(3⁄4″\) must be thinner than the boards \(3⁄4″\)$/);
    expect(
      problemOf(() => {
        checkDesign(makeDesign({ joint: secretJoint(0.625), tailThickness: 0.625 }));
      }),
    ).toMatch(/^joint.lap: lap \(5⁄8″\) must be thinner than the boards \(5⁄8″\)$/);
    expect(() => {
      checkDesign(makeDesign({ joint: secretJoint(0.5) }));
    }).not.toThrow();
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
      expect(
        problemOf(() => {
          checkDesign(makeDesign({ joint: { type: "mitered", ...miters } }));
        }),
      ).toMatch(/^miters leave no width for the dovetails$/);
      expect(
        problemOf(() => {
          checkDesign(makeDesign({ joint: { type: "mitered_half_blind", ...miters } }));
        }),
      ).toMatch(/^miters leave no width for the dovetails$/);
    },
  );

  it("rejects secret mitered miters covering the width, naming the edge to first pin", () => {
    const joint: Joint = { type: "secret_mitered", lap: inches(0.1875), edge: inches(3) };
    expect(
      problemOf(() => {
        checkDesign(makeDesign({ joint }));
      }),
    ).toMatch(/^joint.edge: miters leave no width for the dovetails$/);
    expect(() => {
      checkDesign(makeDesign({ joint: { ...joint, edge: inches(2.75) } }));
    }).not.toThrow();
  });

  it.each<Joint>([
    { type: "mitered", top: inches(1) },
    { type: "mitered_half_blind" },
    { type: "secret_mitered", lap: inches(0.125) },
  ])("rejects boards of different thickness for a $type joint", (joint) => {
    expect(
      problemOf(() => {
        checkDesign(makeDesign({ joint, tailThickness: 0.5, pinThickness: 0.75 }));
      }),
    ).toMatch(
      /^pin_board.thickness: a mitered joint needs both boards the same thickness; make the pin board 1⁄2″, like the tail board$/,
    );
  });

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

  it("rejects a proud or a chamfer on a mitered half-blind joint", () => {
    const joint: Joint = { type: "mitered_half_blind" };
    expect(
      problemOf(() => {
        checkDesign(makeDesign({ joint, proud: 1 / 16 }));
      }),
    ).toMatch(/^proud: nothing stands proud on a mitered half-blind joint; use 0$/);
    expect(
      problemOf(() => {
        checkDesign(makeDesign({ joint, chamfer: 1 / 32 }));
      }),
    ).toMatch(
      /^chamfer: nothing stands proud on a mitered half-blind joint, so there is nothing to chamfer$/,
    );
    expect(() => {
      checkDesign(makeDesign({ joint, proud: 0, chamfer: 0 }));
    }).not.toThrow();
  });

  it("rejects a proud or a chamfer on a secret mitered joint", () => {
    const joint = secretJoint();
    expect(
      problemOf(() => {
        checkDesign(makeDesign({ joint, proud: 1 / 16 }));
      }),
    ).toMatch(/^proud: nothing stands proud on a secret mitered joint; use 0$/);
    expect(
      problemOf(() => {
        checkDesign(makeDesign({ joint, chamfer: 1 / 32 }));
      }),
    ).toMatch(
      /^chamfer: nothing stands proud on a secret mitered joint, so there is nothing to chamfer$/,
    );
    expect(() => {
      checkDesign(makeDesign({ joint }));
    }).not.toThrow();
  });

  it("rejects a chamfer as deep as the proud", () => {
    expect(
      problemOf(() => {
        checkDesign(makeDesign({ proud: 0.125, chamfer: 0.125 }));
      }),
    ).toMatch(/^chamfer \(1⁄8″\) must be less than the proud \(1⁄8″\)$/);
  });

  it("rejects a chamfer without a proud", () => {
    expect(
      problemOf(() => {
        checkDesign(makeDesign({ chamfer: 1 / 16 }));
      }),
    ).toMatch(/^chamfer needs proud: only ends that stand proud are chamfered$/);
  });

  it("accepts no chamfer and no proud", () => {
    expect(() => {
      checkDesign(makeDesign({ chamfer: 0 }));
    }).not.toThrow();
  });
});
