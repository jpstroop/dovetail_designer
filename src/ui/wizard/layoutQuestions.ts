import { CONFIG } from "../../core/config";
import type { Design } from "../../core/design/design";
import { suggestions } from "../../core/design/suggestions";
import { customPinWidths } from "../../core/design/suggestions";
import { layoutOfType } from "../../core/design/suggestions";
import { DesignError } from "../../core/designError";
import type { HalfTails } from "../../core/joint/halfTails";
import { endPinsApply } from "../../core/joint/halfTails";
import { halfTails } from "../../core/joint/halfTails";
import type { Joint } from "../../core/joint/joint";
import { evenOnly } from "../../core/joint/joint";
import type { CustomLayout } from "../../core/layout/layout";
import type { EvenLayout } from "../../core/layout/layout";
import type { GraduatedLayout } from "../../core/layout/layout";
import type { Layout } from "../../core/layout/layout";
import type { LayoutType } from "../../core/layout/layout";
import type { LondonLayout } from "../../core/layout/layout";
import type { RandomLayout } from "../../core/layout/layout";
import type { SpacedLayout } from "../../core/layout/layout";
import { defaultEndPins } from "../../core/layout/layoutDefaults";
import { customTailWeights } from "../../core/layout/layoutPlan";
import { formatLength } from "../../core/units/length";
import { plainNumber } from "../../core/units/length";
import { countScale } from "../controls/scales";
import { numberScale } from "../controls/scales";
import { SLIDERS } from "../controls/sliders";
import type { NumberFormat } from "./question";
import type { Option } from "./question";
import type { Question } from "./question";
import { choiceQuestion } from "./question";
import { lengthQuestion } from "./question";
import { numberQuestion } from "./question";

type EndPinChoice = "half" | "full" | "exact";
type TailSizes = "equal" | "weighted";

const LAYOUTS: ReadonlyArray<Option<LayoutType>> = [
  { value: "even", label: "Even", detail: "equal tails and equal pins" },
  { value: "graduated", label: "Graduated", detail: "tails that shrink from bottom to top" },
  {
    value: "london",
    label: "London",
    detail: "pins as narrow as your narrowest chisel, between wide tails",
  },
  { value: "random", label: "Random", detail: "random pins and tails, repeatable from a seed" },
  { value: "custom", label: "Custom", detail: "you give every pin’s width and each tail’s share" },
];

const END_PINS: ReadonlyArray<Option<EndPinChoice>> = [
  { value: "half", label: "Half", detail: "half the width of the other pins" },
  { value: "full", label: "Full", detail: "the same width as the other pins" },
  { value: "exact", label: "Exact", detail: "a width you give" },
];

const TAIL_SIZES: ReadonlyArray<Option<TailSizes>> = [
  { value: "equal", label: "Equal", detail: "all the tails the same size" },
  { value: "weighted", label: "Weighted", detail: "give each tail a share" },
];

const COUNT: NumberFormat = { format: String, read: countScale(SLIDERS.tails).parse };
const NUMBER: NumberFormat = { format: plainNumber, read: numberScale(SLIDERS.ratio).parse };

function withLayout(design: Design, layout: Layout): Design {
  return { ...design, layout };
}

function tailsQuestion(layout: SpacedLayout): Question {
  return numberQuestion(
    {
      id: "tails",
      prompt: `Number of tails (about one per ${formatLength(CONFIG.tailSpacing, "in")} of width)`,
      offer: (design) => suggestions(design).tails,
      get: () => undefined,
      set: (design, tails) => withLayout(design, { ...layout, tails }),
      optional: true,
    },
    COUNT,
  );
}

const PIN_WIDTH = "Pin width at the baseline, the pin’s wide end (half the pin board’s thickness)";
const LONDON_PIN_WIDTH =
  "Pin width at the baseline, the pin’s wide end (often your narrowest chisel’s width, plus " +
  "any clearance)";

function pinWidthQuestion(layout: EvenLayout | GraduatedLayout | LondonLayout): Question {
  return lengthQuestion({
    id: "pin-width",
    prompt: layout.type === "london" ? LONDON_PIN_WIDTH : PIN_WIDTH,
    offer: (design) => suggestions(design).pinWidth,
    get: () => undefined,
    set: (design, pinWidth) => withLayout(design, { ...layout, pinWidth }),
    optional: true,
  });
}

function ratioQuestion(layout: GraduatedLayout): Question {
  return numberQuestion(
    {
      id: "ratio",
      prompt: "How much bigger each tail is than the one above it (a ratio)",
      offer: () => CONFIG.graduatedRatio,
      get: () => undefined,
      set: (design, ratio) => withLayout(design, { ...layout, ratio }),
      optional: true,
    },
    NUMBER,
  );
}

function randomQuestions(layout: RandomLayout): ReadonlyArray<Question> {
  return [
    numberQuestion(
      {
        id: "seed",
        prompt: "Seed (change it for a different joint)",
        offer: () => CONFIG.randomSeed,
        get: () => undefined,
        set: (design, seed) => withLayout(design, { ...layout, seed }),
        optional: true,
      },
      COUNT,
    ),
    lengthQuestion({
      id: "pin-width-min",
      prompt: "Narrowest interior pin at the baseline",
      offer: (design) => suggestions(design).pinWidthMin,
      get: () => undefined,
      set: (design, pinWidthMin) => withLayout(design, { ...layout, pinWidthMin }),
      optional: true,
    }),
    lengthQuestion({
      id: "pin-width-max",
      prompt: "Widest interior pin at the baseline",
      offer: (design) => suggestions(design).pinWidthMax,
      get: () => undefined,
      set: (design, pinWidthMax) => withLayout(design, { ...layout, pinWidthMax }),
      optional: true,
    }),
    numberQuestion(
      {
        id: "variation",
        prompt: "How much tail widths vary, from 0 (not at all) to just under 1",
        offer: () => CONFIG.randomVariation,
        get: () => undefined,
        set: (design, variation) => withLayout(design, { ...layout, variation }),
        optional: true,
      },
      NUMBER,
    ),
  ];
}

function halfEndPin(design: Design, layout: SpacedLayout): number {
  const half = { ...layout, endPins: "half" as const, endPinWidth: undefined };
  return suggestions(withLayout(design, half)).endPinWidth;
}

function endPinQuestions(layout: SpacedLayout): ReadonlyArray<Question> {
  const usual = defaultEndPins(layout.type);
  const choice = choiceQuestion({
    id: "end-pins",
    prompt: "End pins, at the top and bottom edges",
    options: END_PINS,
    get: () => usual,
    set: (design, picked: EndPinChoice) => {
      if (picked === "exact") {
        return withLayout(design, { ...layout, endPinWidth: halfEndPin(design, layout) });
      }
      return withLayout(design, { ...layout, endPins: picked === usual ? undefined : picked });
    },
  });
  if (layout.endPinWidth === undefined) return [choice];
  return [
    choice,
    lengthQuestion({
      id: "end-pin-width",
      prompt: "End pin width at the baseline",
      offer: (design) => halfEndPin(design, layout),
      get: () => undefined,
      set: (design, endPinWidth) => withLayout(design, { ...layout, endPinWidth }),
      optional: false,
    }),
  ];
}

function spacedQuestions(layout: SpacedLayout, joint: Joint): ReadonlyArray<Question> {
  const ends = endPinsApply(joint) ? endPinQuestions(layout) : [];
  switch (layout.type) {
    case "even":
      return [tailsQuestion(layout), pinWidthQuestion(layout), ...ends];
    case "graduated":
      return [tailsQuestion(layout), pinWidthQuestion(layout), ratioQuestion(layout), ...ends];
    case "london":
      return [pinWidthQuestion(layout), tailsQuestion(layout), ...ends];
    case "random":
      return [tailsQuestion(layout), ...randomQuestions(layout), ...ends];
  }
}

type Edge = "bottom" | "top";

function edgeAt(index: number, last: number, atBottom: boolean, atTop: boolean): Edge | undefined {
  if (index === 0 && atBottom) return "bottom";
  return index === last && atTop ? "top" : undefined;
}

function customPinQuestion(
  layout: CustomLayout,
  ends: HalfTails,
  width: number,
  index: number,
): Question {
  const edge = edgeAt(index, layout.pinWidths.length - 1, !ends.bottom, !ends.top);
  return lengthQuestion({
    id: `custom-pin-${index}`,
    prompt: `Pin ${index + 1}${edge === undefined ? "" : ` (${edge} edge)`} width at the baseline, its wide end`,
    offer: () => width,
    get: () => undefined,
    set: (design, value) => {
      const pinWidths = layout.pinWidths.map((old, at) => (at === index ? value : old));
      return withLayout(design, { ...layout, pinWidths });
    },
    optional: false,
  });
}

function weightQuestion(
  layout: CustomLayout,
  weights: ReadonlyArray<number>,
  ends: HalfTails,
  suggested: ReadonlyArray<number>,
  offered: number,
  index: number,
) {
  const edge = edgeAt(index, suggested.length - 1, ends.bottom, ends.top);
  const half = edge === undefined ? "" : `, the half tail at the ${edge} edge`;
  return numberQuestion(
    {
      id: `custom-weight-${index}`,
      prompt: `Tail ${index + 1} share (relative${half})`,
      offer: () => offered,
      get: () => undefined,
      set: (design, weight) => {
        const tailWeights = weights.map((old, at) => (at === index ? weight : old));
        return withLayout(design, { ...layout, tailWeights });
      },
      optional: false,
    },
    NUMBER,
  );
}

function customQuestions(layout: CustomLayout, ends: HalfTails): ReadonlyArray<Question> {
  const suggested = customTailWeights(layout.pinWidths.length, ends);
  const weights = layout.tailWeights;
  return [
    numberQuestion(
      {
        id: "custom-tails",
        prompt: "Number of tails",
        offer: () => layout.pinWidths.length - 1,
        get: () => undefined,
        set: (design, tails) => {
          if (tails < 1) throw new DesignError("enter a whole number of at least 1");
          return withLayout(design, { type: "custom", pinWidths: customPinWidths(design, tails) });
        },
        optional: false,
      },
      COUNT,
    ),
    ...layout.pinWidths.map((width, index) => customPinQuestion(layout, ends, width, index)),
    choiceQuestion({
      id: "tail-sizes",
      prompt: "Tail sizes",
      options: TAIL_SIZES,
      get: () => (layout.tailWeights === undefined ? "equal" : "weighted"),
      set: (design, sizes) => {
        const tailWeights = sizes === "equal" ? undefined : suggested;
        return withLayout(design, { ...layout, tailWeights });
      },
    }),
    ...(weights === undefined
      ? []
      : suggested.map((offered, index) =>
          weightQuestion(layout, weights, ends, suggested, offered, index),
        )),
  ];
}

const LAYOUT_TYPE = choiceQuestion({
  id: "layout-type",
  prompt: "Layout",
  options: LAYOUTS,
  get: (design) => design.layout.type,
  set: (design, type) => withLayout(design, layoutOfType(design, type)),
});

/**
 * The layout questions for a design: its type, then the questions that type asks, in order. A
 * joint that takes only the even layout skips the type.
 */
export function layoutQuestions(design: Design): ReadonlyArray<Question> {
  const { layout, joint } = design;
  const questions =
    layout.type === "custom"
      ? customQuestions(layout, halfTails(joint))
      : spacedQuestions(layout, joint);
  return evenOnly(joint) ? questions : [LAYOUT_TYPE, ...questions];
}
